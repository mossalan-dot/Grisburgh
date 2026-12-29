import { api, huidigeCampagne } from './api.js?v=334';
import { init as canvasInit, update as canvasUpdate, stop as canvasStop, acGetal } from './combat-canvas.js?v=55';
import { renderStatblock } from './render-statblock.js?v=10';
import { vanavondHtml } from './vanavond.js?v=1';
import { maakBewaarder, maakConcept, naamOfOud } from './bewaren.js?v=1';

// ── DM Panel ──
// icon() helper is defined globally in app.js; grab a local alias for template use.
const icon    = (...a) => window.icon(...a);
const helpBtn = (key)  => window._helpBtn?.(key) ?? '';

// Vraagt de DM om een reden bij een nee. `false` betekent: hij bedacht zich en
// het verzoek blijft staan — leeg is een geldig antwoord, afbreken niet.
function _redenVragen(vraag) {
  const r = prompt(vraag, '');
  return r === null ? false : r.trim();
}

// De condities staan op één plek; het spelerstabblad leest dezelfde lijst.
import { CONDITIONS, COND_ICON, condGroep } from './conditions.js?v=8';


// Groepen voor de conditie-weergave. Op modulescope zodat de rij in het
// gevechtspaneel en het detailvenster dezelfde bron gebruiken.
// **De indeling stond hier voor de derde keer.** Twee handgeschreven Sets met
// dezelfde ids die ook in `conditions.js` als kleur staan — en die liepen al uit
// de pas: `flying` stond hier bij de situaties en daar bij de condities. Een
// eigen conditie van de campagne kwam er bovendien nooit in, want die kan in een
// vaste Set niet staan. Nu via `condGroep`, net als het Heldenboek.
const _condGroepCls = (cid) => {
  const g = condGroep(cid);
  return g === 'klasse' ? ' co-cond-chip--class' : g === 'situatie' ? ' co-cond-chip--sit' : '';
};

// Compacte conditie-bediening: actieve toestanden als chips (klik = weghalen)
// plus één zoekveld, i.p.v. een muur van 34 knoppen. Volgt het huisstijlpatroon
// voor kiezers uit CLAUDE.md: zoekbaar <input list> + gedeelde <datalist>.
function _condChips(c, isDM) {
  return (c.conditions || []).map(cid => {
    const cond = CONDITIONS.find(x => x.id === cid);
    if (!cond) return '';
    return `<span class="co-cond-chip${_condGroepCls(cid)}${isDM ? ' co-cond-dm' : ''}"
      title="${esc(cond.desc)}"
      ${isDM ? `onclick="event.stopPropagation();window.dmPanel.combatCondToggle('${escArg(c.id)}','${cid}')"` : ''}
      >${esc(cond.label)}${isDM ? ' ' + icon('x') : ''}</span>`;
  }).join('');
}

// Chips + zoekveld. De aanroeper bepaalt de omhulling, want de bestaande markup
// wikkelt de chips soms al in een eigen <div> of <span>.
function _condControl(c, isDM) {
  const chips = _condChips(c, isDM);
  if (!isDM) return chips ? `<div class="co-active-conds">${chips}</div>` : '';
  return `<div class="co-cond-compact">
      ${chips ? `<div class="co-active-conds">${chips}</div>` : ''}
      <input class="co-cond-add" list="co-cond-dl" placeholder="+ Condition…"
        onchange="window.dmPanel.combatCondAdd('${escArg(c.id)}', this)"
        onclick="event.stopPropagation()">
    </div>`;
}

// Eén datalist voor álle conditie-zoekvelden samen. Hij hangt aan de body i.p.v.
// in de markup, want anders zou hij per combatant-rij herhaald worden — en een
// <datalist> met een dubbel id is ongeldig. Per optie een groepslabel, zodat je
// in de lijst ziet of iets een klassefeature of een situatie is.
function _ensureCondDatalist() {
  const bestaand = document.getElementById('co-cond-dl');
  // **Opnieuw bouwen als er iets bij is gekomen.** Hij werd één keer gemaakt en
  // daarna nooit meer; een conditie die de DM middenin een sessie aanmaakt
  // stond dan wel in het Heldenboek maar niet in zijn eigen picker.
  if (bestaand && Number(bestaand.dataset.n) === CONDITIONS.length) return;
  bestaand?.remove();
  const dl = document.createElement('datalist');
  dl.id = 'co-cond-dl';
  dl.dataset.n = String(CONDITIONS.length);
  dl.innerHTML = CONDITIONS.map(x =>
    `<option value="${esc(x.label)}">${{ klasse: 'klasse', situatie: 'situatie' }[condGroep(x.id)] || 'condition'}</option>`
  ).join('');
  document.body.appendChild(dl);
}

// Eén ladder voor álle vage HP-weergaven: het spelersscherm en het tafelscherm
// hanteerden eerst verschillende woorden én verschillende drempels, zodat
// dezelfde combatant op twee schermen naast elkaar anders werd omschreven.
// Zeven staten (100 / 80 / 60 / 40 / 20 / >0 / 0): genoeg om spanning op te
// bouwen zonder de exacte HP weg te geven.
const HP_LABELS = [
  { min: 1.00,      label: 'ongedeerd',      cls: 'hp-full' },
  { min: 0.80,      label: 'geschaafd',      cls: 'hp-scratched' },
  { min: 0.60,      label: 'licht gewond',   cls: 'hp-light' },
  { min: 0.40,      label: 'gewond',         cls: 'hp-wounded' },
  { min: 0.20,      label: 'zwaar gewond',   cls: 'hp-heavy' },
  { min: 0.0001,    label: 'stervend',       cls: 'hp-critical' },
  { min: -Infinity, label: 'buiten gevecht', cls: 'hp-dead' },
];

// Een speler krijgt de cijfers van een ander niet meer binnen — de server
// stuurt hem `hpStaat`/`hpCls`/`hpPct` in plaats van hp en maxHp (zie
// `_combatVoorSpeler` in routes/api.js). Krijgen we die mee, dan gebruiken we
// ze; anders (DM, tafelscherm, eigen personage) rekenen we zoals altijd.
function hpStatus(hp, maxHp, c) {
  if (c && c.hpStaat) return { label: c.hpStaat, cls: c.hpCls || '' };
  const pct = maxHp > 0 ? hp / maxHp : 0;
  return HP_LABELS.find(l => pct >= l.min) || HP_LABELS[HP_LABELS.length - 1];
};

// De kamer opent op Vanavond; na herladen op het tabblad waar je was.
let _activeTab = (() => { try { return sessionStorage.getItem('dmTab') || 'vanavond'; } catch { return 'vanavond'; } })();
let _tables = [];
// De boeken die in de progressie voorkomen, voor de instelling "uit welke
// boeken mogen ze kiezen". Lui opgehaald: alleen het instellingenscherm
// vraagt ernaar.
let _pmBoeken = [];
let _editingTableId = null;
let _editingTableType = 'simple';
let _editingTableDelen = [];   // de tafels waaruit een combinatie is opgebouwd
let _combat = null;
let _combatLoaded = false;
let _selectedCombatantId = null;
let _monsters = [];

// ── Combat overlay tabs (speler) ──
// Heeft de speler het gevechtsscherm zélf opengeklapt?
//
// Een gevecht hoort zijn scherm niet over te nemen: nu er een tafelvenster is,
// kijkt de speler dáár naar het gevecht en gebruikt hij zijn telefoon voor zijn
// eigen blad. Het scherm begon geminimaliseerd als je de pagina tijdens een
// gevecht laadde, maar klapte volledig open zodra er iets veranderde terwijl je
// al keek. Deze vlag maakt het een keuze van de speler in plaats van van de
// laatste socket-update; de DM en het tafelscherm raken hem niet.
let _coSpelerOpen = false;
let _combatOverlayTab = 'gevecht';
let _lastCombat = null;

const _CO_AB_LABELS = { str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA' };
const _CO_SKILLS = [
  { key: 'acrobatics',    label: 'Acrobatics',      ab: 'dex' },
  { key: 'animalHandling',label: 'Animal Handling',  ab: 'wis' },
  { key: 'arcana',        label: 'Arcana',            ab: 'int' },
  { key: 'athletics',     label: 'Athletics',         ab: 'str' },
  { key: 'deception',     label: 'Deception',         ab: 'cha' },
  { key: 'history',       label: 'History',           ab: 'int' },
  { key: 'insight',       label: 'Insight',           ab: 'wis' },
  { key: 'intimidation',  label: 'Intimidation',      ab: 'cha' },
  { key: 'investigation', label: 'Investigation',     ab: 'int' },
  { key: 'medicine',      label: 'Medicine',          ab: 'wis' },
  { key: 'nature',        label: 'Nature',            ab: 'int' },
  { key: 'perception',    label: 'Perception',        ab: 'wis' },
  { key: 'performance',   label: 'Performance',       ab: 'cha' },
  { key: 'persuasion',    label: 'Persuasion',        ab: 'cha' },
  { key: 'religion',      label: 'Religion',          ab: 'int' },
  { key: 'sleightOfHand', label: 'Sleight of Hand',   ab: 'dex' },
  { key: 'stealth',       label: 'Stealth',           ab: 'dex' },
  { key: 'survival',      label: 'Survival',          ab: 'wis' },
];
let _monsterChapterFilter    = '';
let _monsterPage             = 0;
let _encChapterFilter        = '';   // akte-filter voor encounters (net als monsters)
let _encPage                 = 0;
let _editingMonsterId        = null;
let _editingMonsterIsNew     = false;
let _editingMonsterImageId   = null;
let _editingMonsterFocus     = '';
let _monsterFocusTimer       = null;

// ── Reveal strip state ──
let _revealChapter = null;
let _revealQueue   = []; // [{sessieId, imgId, caption, url}]
let _revealLoading = false;

// ── Aktes-tab state ──
let _akteOpen = new Set();      // welke aktes hun regie-script uitgeklapt hebben

// ── Regie-balk state ──
let _rbScript     = [];        // script items voor huidige akte
let _rbChapter    = null;      // huidige akte key
let _rbTitle      = '';        // weergavetitel
let _rbFilter     = 'all';     // 'all' | 'image' | 'entity' | 'encounter'
let _rbRevealed   = new Set(); // item-IDs die al onthuld zijn (session-local)
let _rbMinimized  = false;
let _rbGroep      = null; // groep waarvoor de voortgang geldt
let _rbVoortgangT = null; // debounce-timer voor het opslaan
let _rbEntityImg  = {};   // entityId → imageId, voor de thumbnails in de strip
let _rbSecretIds  = new Set(); // entity-IDs in deze akte die een geheim hebben
// Documenten met tekst (die kun je op het tafelscherm leggen) en documenten
// die gecodeerd zijn (die kun je daarna laten ontcijferen). Twee aparte
// verzamelingen, want een gewone brief mag ook op tafel.
let _rbBriefIds   = new Set();
let _rbCodeIds    = new Set();

// ── Spreuken state ──
let _spellList   = null;   // null = not yet loaded, [] = loaded (possibly empty)
let _spellQuery  = '';
let _spellDetail = null;   // currently viewed spell data object
let _setupSelectedType      = 'monster';
let _setupSelectedPresetId  = null;
let _setupSelectedEntityId  = null;
let _setupPersonages        = [];

function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};
// JS-string-escape voor inline onclick-handlers (apostrof, quote, backslash, newline).
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
function escArg(s) {
  return esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
}

function escJS(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '');
}

export function initDmPanel() {
  // **Aanvullen, niet vervangen.** Een paar handlers hangen zichzelf op
  // modulehoogte aan `window.dmPanel` (regel ~7323 zet daarvoor een leeg
  // object klaar): beursToggle, beursOpslaan,
  // marktGebiedenLeeg en conceptBesluit. Die draaien bij het importeren,
  // dus vóór deze functie — en een kale toewijzing hier gooide ze alle vijf
  // weg. De knoppen die ze aanroepen deden daarna niets: de gedeelde beurs
  // was niet aan te zetten, de gebieden van de Markt niet te bewaren en een
  // personage-concept niet goed te keuren. Geen foutmelding, want een
  // inline `onclick` die struikelt schrijft alleen in de console.
  window.dmPanel = Object.assign(window.dmPanel || {}, {
    switchTab(tab) { _switchTab(tab); },
    // Waar sta je nu? Het meldtabje vult daarmee zijn eerste regel in, zodat een
    // DM niet hoeft uit te leggen waar hij was toen het misging.
    huidigeTab() { return _activeTab; },
    renderMeesterkamer() {
      _buildTabs();
      _switchTab(_activeTab);
    },

    // Spreuken
    spellSearch: _spellSearch,
    spellOpen:   _spellOpen,
    spellBack:   _spellBack,
    // Spreukafbeelding via de mediabibliotheek: kies bestaand óf upload nieuw; de gekozen
    // file wordt server-side gekopieerd naar de vaste id spell-img-<index>.
    pickSpellImage: function(index, naam) {
      window.mediaPicker.open({
        type: 'afbeelding',
        suggestedName: (naam || 'spreuk').toLowerCase().replace(/\s+/g, '-'),
        onSelect: async (srcId) => {
          try {
            await api.copyFile(`spell-img-${index}`, srcId);
            const thumb = document.getElementById('dm-spell-img-thumb');
            if (thumb) { thumb.src = `/api/files/spell-img-${index}?t=${Date.now()}`; thumb.style.display = 'block'; }
          } catch(e) { console.warn('Afbeelding instellen mislukt:', e); }
        },
      });
    },

    // Mediabibliotheek
    mediaSearch:        _mediaSearch,
    mediaSetType:       _mediaSetType,
    mediaGebruik(id) {
      const f = _mediaFiles.find(x => x.id === id);
      if (!f) return;
      const lab = (l) => (typeof l === 'string' ? { tekst: l } : (l || { tekst: '?' }));
      const rijen = (f.gebruik || []).map(l => {
        const g = lab(l);
        return g.id
          ? `<button class="dm-btn dm-btn-sm dm-btn-ghost" style="width:100%;justify-content:flex-start"
               onclick="window.app.closeModal();window._openDetail('${escArg(g.soort)}','${escArg(g.id)}')">
               ${icon('arrow-up-right')} ${esc(g.tekst)}</button>`
          : `<div class="dm-hint" style="padding:4px 2px">${esc(g.tekst)}</div>`;
      }).join('');
      window.app.openModal(f.naam, 'waar dit bestand gebruikt wordt',
        `<div class="dm-knoprij" style="flex-direction:column;align-items:stretch;gap:4px">${rijen}</div>`);
    },
    mediaToggleWezen:   _mediaToggleWezen,
    mediaSetSort:       _mediaSetSort,
    mediaToggleSel:     _mediaToggleSel,
    mediaRename:        _mediaRename,
    mediaDelete:        _mediaDelete,
    mediaDeleteSelected: _mediaDeleteSelected,
    mediaPlay:          _mediaPlay,
    mediaCleanupNames:   _mediaCleanupNames,
    mediaRenameToggleAll: _mediaRenameToggleAll,
    mediaRenameApply:    _mediaRenameApply,

    importObsidian:  _importObsidian,

    // Tafels
    factiesLabelSave: _factiesLabelSave,
    tabelRoll:     _tabelRoll,
    tabelEdit:     _tabelEdit,
    tabelDelete:   _tabelDelete,
    tabelSave:     _tabelSave,
    tabelNew:      _tabelNew,
    naamGenereer:  _naamGenereer,
    weerSeason:    _weerSeason,
    weerGenereer:  _weerGenereer,
    tabelCancel:   () => { _editingTableId = null; if (!_tafelTerug()) _renderTafels(); },
    tabelTypeChange(val) {
      _editingTableType = val;
      if (val === 'combined' && _editingTableDelen.filter(Boolean).length < 2) _editingTableDelen = ['', ''];
      _renderTafels();
    },
    tabelDeel(i, id)     { _editingTableDelen[i] = id; },
    tabelDeelErbij()     { _editingTableDelen.push(''); _renderTafels(); },
    tabelDeelWeg(i)      { _editingTableDelen.splice(i, 1); _renderTafels(); },
    tabelSelect:   (id) => {
      document.getElementById('dm-tabel-select').value = id;
      _renderTafelResult(null);
    },

    // Monster library
    monsterNew:          _monsterNew,
    monsterEdit:         _monsterEdit,
    monsterModal:        _monsterModal,
    encTierChange:       _encTierChange,
    encRowRoll:          _encRowRoll,
    encHpAlles:          _encHpAlles,
    monsterCancel:       _monsterCancel,
    monsterSave:         _monsterSave,
    monsterDelete:       _monsterDelete,
    srdSearch:           _srdSearch,
    srdImport:           _srdImport,
    geluidenSubtab:      (id) => _geluidenSubtabKies(id),
    monsterFilterChapter: _monsterFilterChapter,
    monsterPage:          _monsterPage_set,
    monsterPickImage:   _monsterPickImage,
    monsterRemoveImage: _monsterRemoveImage,
    monsterAddToCombat: _monsterAddToCombat,
    monsterStatblock:   _showStatblock,
    combatStatblock:    _showStatblockForCombatant,

    // Encounters
    encNew:             _encNew,
    encFilterChapter:   _encFilterChapter,
    encPage:            _encPage_set,
    encEdit:            _encEdit,
    // Vanuit de kamerzijbalk van een dungeon: de kaart dicht, de Meesterkamer
    // open op de encounter-editor met dít gevecht erin. Zonder deze weg kon je
    // een gevecht wél aanmaken in een kamer maar nergens vullen zonder de
    // dungeon af te sluiten en het zelf terug te zoeken.
    encEditVanuitKaart: (id) => {
      window._closeKaartFullscreen?.();
      _gevechtSubTab = 'encounters';
      window.app?.switchSection?.('meesterkamer');
      _switchTab('gevecht');
      _encEdit(id);
    },
    encCancel:          _encCancel,
    encSave:            _encSave,
    encDelete:          _encDelete,
    encStart:           _encStart,
    encAddRow:          _encAddRow,
    encRemoveRow:       _encRemoveRow,
    encLootGoud:        _encLootGoud,
    encLootItemAdd:     _encLootItemAdd,
    encLootItemRemove:  _encLootItemRemove,
    encLootItemField:   _encLootItemField,
    encLootPick:        _encLootPick,
    encLootKies:        (veld) => _encLootKies(veld),
    encLairErbij:       () => _encLairErbij(),
    encLairPreset:      (i, v) => _encLairPreset(i, v),
    encLairVeld:        (i, p, v) => _encLairVeld(i, p, v),
    encLairWeg:         (i) => _encLairWeg(i),
    encOvergang:        (v) => _encOvergangKies(v),
    encLootNieuw:       () => _encLootNieuw(),
    encRowMonsterChange: _encRowMonsterChange,
    encRowChange:       _encRowChange,
    encPickBackdrop:    _encPickBackdrop,
    encBackdropClear:   _encBackdropClear,
    encSetPreset: (id) => {
      _encCanvasPreset = (_encCanvasPreset === id) ? null : id; // toggle
      _renderEncounters();
    },

    // Gevecht — setup (voor start)
    setupTypeChange:   _setupTypeChange,
    setupPresetChange: _setupPresetChange,
    setupMonsterPick:  _setupMonsterPick,
    setupEntityChange: _setupEntityChange,
    setupZoek:         (veld) => _setupZoek(veld),
    setupAddSubmit:    _setupAddSubmit,
    setupReset:        _setupReset,
    setupInitChange:   _setupInitChange,
    voegMetgezellen:   _voegMetgezellen,

    // Gevecht — tijdens combat (overlay)
    combatStart:      _combatStart,
    combatEnd:        _combatEnd,
    combatNextTurn:   _combatNextTurn,
    combatPrevTurn:   _combatPrevTurn,
    combatMinimize:   () => {
      _coSpelerOpen = false;
      const el = document.getElementById('combat-overlay');
      if (el) {
        el.classList.add('minimized');
        el.querySelector('.co-backdrop-el')?.classList.add('hidden');
      }
      canvasStop();
    },
    combatExpand:     () => {
      _coSpelerOpen = true;
      const el = document.getElementById('combat-overlay');
      if (el) {
        el.classList.remove('minimized');
        el.querySelector('.co-backdrop-el')?.classList.remove('hidden');
        // Entrance-animatie bij uitklappen
        const combatModal = el.querySelector('.combat-modal');
        if (combatModal) {
          combatModal.classList.remove('co-entering');
          void combatModal.offsetHeight;
          combatModal.classList.add('co-entering');
        }
      }
      const canvasEl = document.getElementById('combat-canvas');
      if (canvasEl && _combat) canvasInit(canvasEl, _combat);
    },
    combatAddForm:        () => { document.getElementById('co-add-form')?.classList.remove('hidden'); },
    combatAddSubmit:      _combatAddSubmit,
    combatAddCancel:      () => { document.getElementById('co-add-form')?.classList.add('hidden'); },
    combatAddTypeChange:  _combatAddTypeChange,
    combatAddPresetChange: _combatAddPresetChange,
    combatHpChange:   _combatHpChange,
    combatHpInput:    _combatHpInput,
    combatApplyDamage: _combatApplyDamage,
    combatApplyHeal:   _combatApplyHeal,
    playerHpChange:   _playerHpChange,
    playerHpInput:    _playerHpInput,
    combatThpChange:  _combatThpChange,
    combatThpInput:   _combatThpInput,
    combatInitChange: _combatInitChange,
    combatCondToggle:  _combatCondToggle,
    combatRemove:      _combatRemove,
    combatSetWinner:   _combatSetWinner,
    combatDeathSave:        _combatDeathSave,
    combatSelectCombatant:  _combatSelectCombatant,
    combatAcChange:         _combatAcChange,
    combatHpSlide:          _combatHpSlide,
    combatApplyThp:         _combatApplyThp,
    combatCondAdd:          _combatCondAdd,

    // Lootverdeler
    lootOpen:        _lootOpen,
    lootEvNieuw:      (bronId) => _lootEvNieuw(bronId),
    lootEvKopieVan:   (veld) => {
      const naam = String(veld?.value || '').trim().toLowerCase();
      const bron = _lootEvents.find(e => String(e.naam || '').toLowerCase() === naam);
      if (!bron) {
        veld.classList.add('dm-input--err');
        setTimeout(() => veld.classList.remove('dm-input--err'), 1200);
        return;
      }
      veld.value = '';
      _lootEvNieuw(bron.id);
    },
    lootEvBewerk:     _lootEvBewerk,
    lootEvAnnuleer:   _lootEvAnnuleer,
    lootEvVeld:       _lootEvVeld,
    lootEvGoud:       _lootEvGoud,
    lootEvBereik:     (tekst, veld) => _lootEvBereik(tekst, veld),
    lootEvDungeon:    _lootEvDungeon,
    lootEvRandom:     _lootEvRandom,
    lootEvItemAdd:    _lootEvItemAdd,
    lootEvItemDel:    _lootEvItemDel,
    lootEvItemVeld:   _lootEvItemVeld,
    lootEvItemKoppel: _lootEvItemKoppel,
    lootEvItemTafel:  _lootEvItemTafel,
    lootEvMimic:      _lootEvMimic,
    lootEvOpslaan:    _lootEvOpslaan,
    lootEvVerwijder:  _lootEvVerwijder,
    lootEvKopie:      _lootEvKopie,
    lootSelToggle:    _lootSelToggle,
    lootOnthulSelectie: _lootOnthulSelectie,
    lootVerdelingOpenen: _lootVerdelingOpenen,
    lootReveal:      _lootReveal,
    lootVerdeeld:    _lootVerdeeld,
    lootCancel:      _lootCancel,
    lootGoudChange:  _lootGoudChange,
    lootItemAdd:     _lootItemAdd,
    lootItemRemove:  _lootItemRemove,
    lootItemField:   _lootItemField,
    lootToewijzen:   _lootToewijzen,
    refreshLoot:     () => { if (document.getElementById('loot-modal-body')) _renderLootModalBody(); },
    onLootVerdeeld:  (uitslag) => { _lootLaatsteUitslag = uitslag; if (document.getElementById('loot-modal-body')) _renderLootModalBody(); },

    // Reveal strip
    setRevealChapter(key) { _revealChapter = key || null; _loadRevealQueue(_revealChapter); },
    revealImage:      _revealImage,
    renderRevealStrip: _renderRevealStrip,
    closeRevealStrip() {
      _revealChapter = null;
      _revealQueue   = [];
      const el = document.getElementById('dm-reveal-strip');
      if (el) { el.classList.remove('dm-reveal-strip--visible', 'dm-reveal-strip--minimized'); el.innerHTML = ''; }
    },
    toggleRevealStrip() {
      const el = document.getElementById('dm-reveal-strip');
      if (!el) return;
      const isMinimized = el.classList.contains('dm-reveal-strip--minimized');
      if (isMinimized) {
        el.classList.remove('dm-reveal-strip--minimized');
        _renderRevealStrip();
      } else {
        el.classList.add('dm-reveal-strip--minimized');
        el.innerHTML = `<button onclick="window.dmPanel.toggleRevealStrip()" title="Uitklappen"
          style="writing-mode:vertical-rl;transform:rotate(180deg);background:none;border:none;cursor:pointer;
                 color:var(--color-ink-medium);font-size:10px;font-weight:600;letter-spacing:.05em;padding:8px 0;width:100%;text-align:center;">
          ${icon('image')} Afbeeldingen
        </button>`;
      }
    },

    // Aktes (voorbereiding & regie — verhuisd vanuit het Logboek)
    akteNieuw:    () => _akteNieuw(),
    // Sessieverslagen — de editor zelf leeft in render-archief.js, net als bij
    // het regie-script; hier alleen de aanroepen.
    verslagNieuw:   (ch) => window._openSessieEditor?.(null, ch),
    verslagBewerk:  (id) => window._openSessieEditor?.(id),
    verslagVerwijder: (id) => window._deleteSessie?.(id),
    async verslagVis(id, zichtbaar) {
      try {
        await api.updateSessieLog(id, { visible: !zichtbaar });
        await _renderAktes(true);
      } catch (e) { _showToast('Kon zichtbaarheid niet wijzigen'); }
    },
    akteImport:   () => _akteImportWizard(),
    checklist:    () => _checklistOpen(),
    uitnodigen:   () => _uitnodigenOpen(),
    async uitnodigingIn(id) {
      if (!confirm('Deze uitnodiging intrekken?\n\nDe link werkt daarna niet meer.')) return;
      try { await api.trekUitnodigingIn(id); _renderInstellingen(); }
      catch (e) { alert('Intrekken lukt niet: ' + (e.message || e)); }
    },
    async foutWeg(id) {
      if (id === 'alles' && !confirm('Alles opruimen?\n\nDe lijst gaat leeg; wat er nog misgaat komt vanzelf terug.')) return;
      try { await api.wisFout(id); _renderInstellingen(); }
      catch (e) { alert('Opruimen lukt niet: ' + (e.message || e)); }
    },
    akteImpAnalyse: () => _akteImpAnalyse(),
    akteImpToggle:  (id) => _akteImpToggle(id),
    akteImpField:   (id, f, val) => _akteImpField(id, f, val),
    akteImpEntityPick: (id, val) => _akteImpEntityPick(id, val),
    akteImpMonField:(id, mi, f, val) => _akteImpMonField(id, mi, f, val),
    akteImpApply:   () => _akteImpApply(),
    akteToggle:   (ch) => { if (_akteOpen.has(ch)) _akteOpen.delete(ch); else _akteOpen.add(ch); _renderAktes(true); },
    akteSpeel:    (ch) => { const i = (window.app?.state?.meta?.hoofdstukken || {})[ch] || {}; window._speelAkte?.(ch, i.num, i.title || ch); },
    akteBewerk:   (ch) => window._editAkte?.(ch),
    akteVisToggle:(ch, hidden) => window._toggleChapterVisibility?.(ch, hidden),

    // Regie-balk
    aanwezigheidToggle:      (groepId, charId) => _aanwezigheidToggle(groepId, charId),
    naarTabletmodus:         () => _naarTabletmodus(),
    dmWachtwoordOpslaan:     () => _dmWachtwoordOpslaan(),
    partyLidErbij:           (gid, veld) => _partyLidErbij(gid, veld),
    partyLidWeg:             (id, naam, party, gid) => _partyLidWeg(id, naam, party, gid),
    partyOpen:               (gid) => _partyOpen(gid),
    instSubtab:              (id) => _instSubtabKies(id),
    partyActiefMaken:        (gid) => _partyActiefMaken(gid),
    regieBalkLoad:           (key, title) => _loadRegieBalk(key, title),
    campagneAdresVolg:       _campagneAdresVolg,
    regieBalkReveal:         (id) => _revealRegieBalkItem(id),
    // De brief op het gedeelde scherm, en het moment dat de party hem gekraakt
    // heeft. Allebei blijven ze klikbaar: een brief mag twee keer op tafel, en
    // ontcijferen kan maar één keer maar de knop verdwijnt niet — dan zou je
    // denken dat je iets verkeerd deed.
    async regieBalkNaarTafel(id) {
      const item = _rbScript.find(x => x.id === id);
      if (!item?.entityId) return;
      try {
        const r = await api.post(`/entities/documenten/${item.entityId}/tafelscherm`, {});
        window._showToast?.(`${icon('monitor')} Op het tafelscherm${r.gecodeerd ? ' — nog gecodeerd' : ''}.`);
      } catch (e) { alert('Naar het tafelscherm sturen mislukt: ' + e.message); }
    },
    async regieBalkOntcijfer(id) {
      const item = _rbScript.find(x => x.id === id);
      if (!item?.entityId) return;
      try {
        await api.post(`/entities/documenten/${item.entityId}/ontcijfer`, {});
        window._showToast?.(`${icon('lock-open')} De brief is ontcijferd voor deze party.`);
      } catch (e) { alert('Ontcijferen mislukt: ' + e.message); }
    },

    // PKCE: de verifier blijft in deze browser, alleen de code gaat straks naar de
    // server. Zo staat er nergens een client secret — die bestaat niet eens.
    async spotifyKoppel() {
      const clientId = document.getElementById('inst-spotify-client')?.value.trim();
      if (!clientId) { alert('Vul eerst de client-id in.'); return; }
      await api.spotifyMeta({ clientId });
      const verifier = [...crypto.getRandomValues(new Uint8Array(64))]
        .map(b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'[b % 66]).join('');
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('spotify_verifier', verifier);
      const st = await api.spotifyStatus();
      const url = new URL('https://accounts.spotify.com/authorize');
      url.searchParams.set('client_id', clientId);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('redirect_uri', _spotifyRedirect());
      url.searchParams.set('code_challenge_method', 'S256');
      url.searchParams.set('code_challenge', challenge);
      url.searchParams.set('scope', st.scopes);
      location.href = url.toString();
    },
    async spotifyOntkoppel() {
      if (!confirm('De koppeling met Spotify verbreken?')) return;
      await api.spotifyOntkoppel();
      _spotifyInstellingen();
    },
    async spotifyDoel(doel) {
      await api.spotifyMeta({ doel });
      _spotifyInstellingen();
    },
    async spotifyApparaten() {
      try {
        const d = await api.spotifyApparaten();
        const sel = document.getElementById('inst-spotify-apparaat');
        if (!sel) return;
        const lijst = d?.devices || [];
        sel.innerHTML = `<option value="">— wat op dat moment actief is —</option>`
          + lijst.map(x => `<option value="${esc(x.id)}"${x.is_active ? ' selected' : ''}>${esc(x.name)}${x.is_active ? ' (actief)' : ''}</option>`).join('');
        if (!lijst.length) alert('Geen apparaten gevonden. Open Spotify op de computer of telefoon waar het geluid uit moet komen.');
      } catch (e) { alert(e.message); }
    },
    async spotifyApparaatKies(sel) {
      await api.spotifyMeta({
        apparaatId: sel.value,
        apparaatNaam: sel.value ? sel.options[sel.selectedIndex].textContent.replace(/ \(actief\)$/, '') : '',
      });
    },
    async spotifyVolume(v) { await api.spotifyMeta({ volume: v === '' ? undefined : v }); },
    regieBalkRust:           (id) => _regieBalkRust(id),
    // XP uitdelen. Loopt er een gevecht, dan staat het bedrag van dát gevecht
    // als voorstel klaar — de XP staat al op elk statblok, dus dat hoeft de DM
    // niet zelf op te tellen.
    async regieBalkXp(btn) {
      let voorstel = '';
      try {
        const encId = _combat?.encounterId;
        if (encId) {
          const r = await api.get(`/encounters/${encId}/xp`);
          if (r?.totaal) voorstel = String(r.totaal);
        }
      } catch { /* dan zonder voorstel */ }
      const inp = prompt('Hoeveel XP voor iedereen die meedoet?'
        + (voorstel ? `\n\n(Het lopende gevecht is ${voorstel} XP waard.)` : ''), voorstel);
      if (inp === null) return;
      const aantal = parseInt(String(inp).replace(/[^0-9-]/g, ''));
      if (!Number.isFinite(aantal) || aantal === 0) return;
      if (btn) btn.disabled = true;
      try {
        const r = await api.post('/party/xp', { aantal });
        const omhoog = r.magLevel
          ? ` — ${r.magLevel} speler(s) mogen een level omhoog`
          : '';
        _showToast(`${icon('star')} ${aantal > 0 ? '+' : ''}${aantal} XP voor ${r.spelers?.length || 0} speler(s)${omhoog}.`);
      } catch (e) { _showToast('XP uitdelen mislukt: ' + e.message); }
      if (btn) btn.disabled = false;
    },
    // Overstappen op XP terwijl er al gespeeld is laat iedereen op nul staan.
    // Dit legt de nullijn: ieders XP naar het minimum van zijn huidige level.
    // Verlaagt nooit, dus twee keer drukken kan geen kwaad.
    async xpNullijn(btn) {
      if (!confirm('Ieders XP op het minimum voor zijn huidige level zetten?\n\n'
        + 'Wie al meer XP heeft houdt wat hij heeft — er gaat niets af.')) return;
      if (btn) btn.disabled = true;
      try {
        const r = await api.post('/party/xp/nullijn', {});
        _showToast(r.aangepast
          ? `${icon('star')} ${r.aangepast} speler(s) op de nullijn gezet.`
          : `${icon('check')} Iedereen stond al goed.`);
      } catch (e) { _showToast('Nullijn zetten mislukt: ' + e.message); }
      if (btn) btn.disabled = false;
    },
    async regieBalkLevelUp(btn) {
      if (!confirm('Voor iedereen die vanavond meedoet een level-up klaarzetten?')) return;
      if (btn) btn.disabled = true;
      try {
        const r = await api.post('/party/level-up-tegoed', { aantal: 1 });
        _showToast(`${icon('sparkles')} Level-up klaargezet voor ${r.spelers?.length || 0} speler(s).`);
      } catch (e) { _showToast('Klaarzetten mislukt: ' + e.message); }
      if (btn) btn.disabled = false;
    },
    regieBalkLoot:           (id) => _regieBalkLoot(id),
    regieBalkMuziek:         (id) => _regieBalkMuziek(id),
    regieBalkMuziekPauze:    () => api.spotifyPauze().catch(e => alert(e.message)),
    // De lade: de tekst van de akte tijdens het spelen, met de knoppen erin.
    ladeToggle:              () => _ladeToggle(),
    ladeStap:                (d) => _ladeGaNaar(_ladeIdx + d),
    ladeGaNaar:              (i) => _ladeGaNaar(i),
    ladeNaarSectie:          (t) => _ladeNaarSectie(t),
    // Drie standen, zoals een lade: dicht (alleen de kop), half en heel scherm.
    ladeHoogte() {
      _ladeStand = _ladeStand === 'dicht' ? 'half' : _ladeStand === 'half' ? 'hoog' : 'dicht';
      _ladeRender();
    },
    ladeZoek(q)              { _ladeZoek = q || ''; _ladeRender(); document.getElementById('regie-lade-zoek')?.focus(); },
    async ladeSchrijf() {
      const ch = _rbChapter;
      _ladeSluit();
      await window._akteSchrijf?.(ch);
    },
    regieBalkStuurBrief:     (id) => _regieBalkStuurBrief(id),
    regieBalkRevealVague:    (id) => _revealRegieBalkItem(id, 'vague'),
    regieBalkRevealSecret:   (id) => _revealRegieBalkSecretItem(id),
    regieBalkRevealNext:     () => _revealRegieBalkNext(),
    regieBalkFilter:         (f) => { _rbFilter = f; _renderRegieBalk(); },
    regieBalkClose() {
      _rbScript = []; _rbChapter = null; _rbMinimized = false;
      document.body.classList.remove('dm-rb-active');
      _renderRegieBalk();
    },
    regieBalkToggleMinimize() { _rbMinimized = !_rbMinimized; _renderRegieBalk(); },
    regieBalkBrief() { _openRegieBriefPicker(); },
    regieBalkPauze:          () => _regieBalkPauze(),
    ladeBladwijzer:          (i) => {
      const sec = _ladeSecties[i];
      if (!sec) return;
      return _ladeBwGelijk(sec.titel, i)
        ? _ladeBladwijzerZet('', null, true)
        : _ladeBladwijzerZet(sec.titel, i);
    },
    sheetsPrint:             (groep) => _sheetsPrint(groep),
    rustMenu:                (ev) => _rustMenu(ev),
    sfeerMenu:               (ev) => _sfeerMenu(ev),
    terugblikMenu:           (ev) => _terugblikMenu(ev),
    akteHervatToepassen:     () => _akteHervatToepassen(),
    // Zet alle tablets/displays terug naar het sfeerscherm (leeg het gepresenteerde beeld).
    async tabletNaarSfeer(btn) {
      try {
        await api.post('/display/idle', {});
        if (btn) { btn.classList.add('is-actief'); setTimeout(() => btn.classList.remove('is-actief'), 900); }
      } catch { _showToast('Kon de tablet niet terugzetten naar het sfeerscherm'); }
    },
    // #2: ververs de ambiance-snelknop in de regie-balk (bij socket-wijziging)
    syncAmbiance() { _refreshAmbCache().then(() => _renderRegieBalk()); },

    // Campagnes
    campagneSwitchTo:  _campagneSwitchTo,
    campagneWeg:       _campagneWeg,
    campagneWegDoen:   _campagneWegDoen,
    campagneCreate:    _campagneCreate,
    campagneSubmit:    _campagneSubmit,

    // Berichten & Brieven
    berichtenRefresh:   _renderBerichten,
    verzoekenRefresh:   _renderVerzoeken,
    async gockKiezen(characterId, geen = false) {
      const wrap = document.querySelector(`.dm-gock-keuzes[data-char="${characterId}"]`);
      const ids  = geen ? [] : [...(wrap?.querySelectorAll('.dm-gock-vink:checked') || [])].map(v => v.value);
      if (!geen && !ids.length && !confirm('Niets aangevinkt — dan vindt hij geen geheim en komt hij terug met een weetje. Doorgaan?')) return;
      try {
        await api.post(`/gock/verzoek/${characterId}/kies`, { geheimIds: ids });
        _showToast(`${icon('check')} Het dossier is klaargezet.`);
        _renderVerzoeken(); _verzoekenTeller();
      } catch (e) { alert('Mislukt: ' + e.message); }
    },
    async schuldWeg(id, naam) {
      if (!confirm(`De schuld van ${naam} weghalen? Dat kan niet ongedaan gemaakt worden.`)) return;
      try { await api.delete(`/schulden/${id}`); } catch (e) { alert('Mislukt: ' + e.message); }
      _renderSchulden();
    },
    async verzoekLening(reqId, akkoord) {
      const reden = akkoord ? null : _redenVragen('Waarom leent hij niet? (mag leeg blijven)');
      if (reden === false) return;
      const munten = akkoord ? _bedragLeesMunten(`dm-leen-${reqId}`) : null;
      try {
        await api.post(`/woekeraar/verzoek/${reqId}/${akkoord ? 'approve' : 'reject'}`,
          akkoord ? { bedrag: munten } : { reden: reden || '' });
      } catch (e) { alert('Mislukt: ' + e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    // Het gevecht bij de laatste trap. De app begint nooit uit zichzelf een
    // gevecht; dit is de knop waarmee jij dat doet, op het moment dat het
    // uitkomt.
    // De meegeleverde tekst in het veld zetten, zodat je kunt bijschaven in
    // plaats van met een leeg vel te beginnen.
    woekSjabloon(k) {
      const b = _WOEK_BRIEVEN.find(x => x.k === k);
      const veld = document.getElementById('woek-' + k);
      if (!b || !veld) return;
      if (veld.value.trim() && !confirm('Wat hier staat overschrijven met het sjabloon?')) return;
      veld.value = b.sjabloon;
      const titel = document.getElementById('woek-' + k + '-titel');
      if (titel && !titel.value.trim()) titel.value = b.titel;
    },
    async schuldGevecht(encounterId) {
      if (!encounterId) return;
      try { await api.startEncounter(encounterId); _showToast(`${icon('crossed-swords')} Het gevecht staat klaar.`); }
      catch (e) { alert('Starten mislukt: ' + e.message); }
    },
    async onderpandKies(id) {
      const keus = document.getElementById(`dm-ond-${id}`)?.value || '';
      const [soort, itemId, vanId] = keus.split('|');
      const anoniem = !!document.getElementById(`dm-ond-anon-${id}`)?.checked;
      try { await api.post(`/onderpand/${id}`, itemId ? { soort, itemId, vanId, anoniem } : { anoniem }); }
      catch (e) { alert('Mislukt: ' + e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    async schuldOpeisen(id) {
      try { await api.post(`/schulden/${id}/opeisen`, {}); } catch (e) { alert('Mislukt: ' + e.message); }
      _renderSchulden();
    },
    async verzoekSpreuk(reqId, akkoord) {
      // Bij een nee hoort een reden. Hij mag leeg blijven — soms is "nu even
      // niet" het hele antwoord — maar de vraag wordt wél gesteld, want een
      // afwijzing zonder uitleg is precies waar je aan tafel ruzie over krijgt.
      const reden = akkoord ? null : _redenVragen('Waarom niet? (mag leeg blijven)');
      if (reden === false) return;
      try { await (akkoord ? api.approveSpellRequest(reqId) : api.rejectSpellRequest(reqId, reden)); }
      catch (e) { alert('Mislukt: ' + e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    async verzoekMulticlass(reqId, akkoord) {
      const reden = akkoord ? null : _redenVragen('Waarom geen level in die klasse? (mag leeg blijven)');
      if (reden === false) return;
      try { await api.post(`/multiclass-verzoek/${reqId}/${akkoord ? 'approve' : 'reject'}`, { reden: reden || '' }); }
      catch (e) { alert('Mislukt: ' + e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    async verzoekVerkoop(reqId, akkoord) {
      const munten = _bedragLeesMunten(`dm-verk-${reqId}`);
      const bedragCl = munten.fl * 100 + munten.kn * 10 + munten.cl;
      try {
        await (akkoord
          ? api.post(`/items/request/${reqId}/approve`, { bedragCl })
          : api.rejectItemRequest(reqId));
      } catch (e) {
        // Een winkel kan blut zijn. Dat is een verhaal, geen fout — dus vertel
        // het en laat de DM beslissen of de handelaar het tóch ophoest.
        if (e?.data?.kasOp) {
          if (!confirm(`${e.message}\n\nToch uitbetalen? Dan gaat hij erdoorheen.`)) return;
          try { await api.post(`/items/request/${reqId}/approve`, { bedragCl, negeerKas: true }); }
          catch (e2) { alert('Mislukt: ' + e2.message); }
        } else { alert('Mislukt: ' + e.message); }
      }
      _renderVerzoeken(); _verzoekenTeller();
    },
    async verzoekBeurs(reqId, akkoord) {
      const reden = akkoord ? null : _redenVragen('Waarom niet? (mag leeg blijven)');
      if (reden === false) return;
      const m = _bedragLeesMunten(`dm-beurs-${reqId}`);
      try { await api.post(`/beurs-verzoek/${reqId}/${akkoord ? 'approve' : 'reject'}`, akkoord ? { bedragCl: m.fl * 100 + m.kn * 10 + m.cl } : { reden }); }
      catch (e) { alert(e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    async verzoekItem(reqId, akkoord) {
      try { await (akkoord ? api.approveItemRequest(reqId) : api.rejectItemRequest(reqId)); }
      catch (e) { alert('Mislukt: ' + e.message); }
      _renderVerzoeken(); _verzoekenTeller();
    },
    berichtSend:        _berichtSend,
    postSend:           _postSend,
    sjabloonDelete:     _sjabloonDelete,

    // Socket callbacks
    onCombatUpdated(combat) {
      _combat = combat;
      _combatLoaded = true;
      if (_activeTab === 'gevecht') _renderGevecht();
      _renderCombatOverlay(combat);
      // Sync ⚔️-knop in aktebar
      const rbBtn = document.getElementById('dm-rb-combat-btn');
      if (rbBtn) rbBtn.classList.toggle('hidden', !combat?.active);
    },
    refreshCombatOverlay() {
      if (_combat) _renderCombatOverlay(_combat);
    },
  });

  // Load initial combat state
  api.getCombat().then(c => {
    _combat = c;
    _combatLoaded = true;
    _renderCombatOverlay(c);
  }).catch(() => {});
};

// ── Tab knoppen bouwen ──

// Welke tabs zijn "gevecht & monsters"?
const _GEVECHT_TABS = new Set(['gevecht', 'monsters', 'encounters']);
// Welke tabs zijn "diensten"?
const _DIENSTEN_TABS = new Set(['herberg', 'tweespalt', 'gock', 'ursula', 'tempel', 'facties', 'magizoo', 'markt', 'woekeraar', 'toegang']);

// Zet legacy tab-namen om naar nieuwe parent-tab
function _tabToParent(tab) {
  if (_GEVECHT_TABS.has(tab))     return 'gevecht';
  if (_DIENSTEN_TABS.has(tab))    return 'diensten';
  return tab;
};

// Zijbalk-tabs. Het label staat er altijd in de markup maar is alleen zichtbaar
// bij de actieve tab (zie .dm-tab-label in theme.css) — dan hoeft _switchTab
// niets te herbouwen en zie je toch waar je bent zonder op een tooltip te
// wachten. De klassen dm-tab-icon/-label bestonden al in de CSS maar werden
// nergens gebruikt; deze opzet neemt ze weer in gebruik.
// Volgorde op spelmoment, niet op hoe ze ooit zijn aangegroeid. Drie groepjes:
// eerst wat je aan tafel gebruikt (een sessie begint bij Aktes, en de regie-balk
// komt daarvandaan), dan sfeer en improvisatie, en onderaan wat je tússen
// sessies doet. Komt Loot erbij, dan hoort die tussen Gevecht en Rust — dat is
// precies het moment waarop je hem nodig hebt.
// De balk loopt van "nu" naar "ooit". De oude indeling groepeerde op
// onderwerp — spelen, sfeer, beheer — en zette daarmee de mediabibliotheek
// naast wat er op je ligt te wachten, terwijl je het ene tussen twee zinnen
// door aanraakt en het andere een keer per maand. Nu staat er per moment:
//
//   1. Aan tafel    — waar je naar grijpt terwijl er gespeeld wordt.
//   2. Voorbereiden — wat je klaarzet vóór of tussen sessies.
//   3. Standaard    — wat je één keer inricht en daarna laat staan.
//
// Gevecht en Loot staan bij voorbereiden, niet aan tafel: hier bouw je de
// monsterbibliotheek, de encounters en de loot-events. Het dráaien gebeurt op
// het gevechtsscherm en via de regiebalk. Zo ook Geluiden: je koppelt ze hier
// één keer, en tijdens het spelen komen ze uit de regiebalk en de diensten.
//
// Instellingen staat los bovenaan: dat richt je één keer in.
const _DM_TABS = [
  // ── Aan tafel ──
  { id: 'vanavond',  groep: 'tafel',     label: 'Vanavond',  icoon: 'house',   vast: true,             title: 'Vanavond: waar je bent, wie er is en wat er wacht' },
  { id: 'rust',      groep: 'tafel',     label: 'Rust',      icoon: 'moon',                            title: 'Rust — Long &amp; Short Rest' },
  // 'Berichten' past niet op één regel in een kolom van 56px; liever een korter
  // woord dan een afbreking. De tooltip houdt de volledige naam.
  { id: 'berichten', groep: 'tafel',     label: 'Post',      icoon: 'mail',                            title: 'Post — snelle brieven' },
  { id: 'tafels',    groep: 'tafel',     label: 'Tafels',    icoon: 'dice', cls: 'icon-gi',            title: 'Tafels — rollen op een lijst' },
  // Spreuk- en voorwerpverzoeken stonden elk op hun eigen tabblad in het
  // archief; een DM die wil weten wat er op hem wacht moest dus twee plekken
  // langs. Eén tab met allebei — plus Gunnen, de andere richting.
  { id: 'verzoeken', groep: 'tafel',     label: 'Vragen',    icoon: 'hourglass', vast: true,            title: 'Gunnen &amp; verzoeken' },

  // ── Voorbereiden ──
  { id: 'aktes',     groep: 'klaar',     label: 'Aktes',     icoon: 'clipboard-list', vast: true, title: 'Aktes — voorbereiding &amp; regie' },
  { id: 'gevecht',   groep: 'klaar',     label: 'Gevecht',   icoon: 'crossed-swords', vast: true, cls: 'icon-gi', title: 'Gevecht, monsters &amp; encounters' },
  // Eén icoon voor het hele onderwerp: het muntje. Dat staat al op een kamer
  // met een vondst en in de regie-balk, dus de tab hoort hetzelfde te dragen —
  // en het leest prettiger dan de kluis.
  // Buit draagt overal de kluis — zo staat het ook in de akteschrijver, op vijf
  // plekken. Alleen deze tab had het muntje, en dat betekent in de rest van de
  // app geld (de Geldschieter, een bedrag, de beurs).
  { id: 'loot',      groep: 'klaar',     label: 'Loot',      icoon: 'vault',           title: 'Loot — vondsten &amp; verdeling' },

  // ── Standaard ──
  { id: 'diensten',  groep: 'standaard', label: 'Diensten',  icoon: 'building',                        title: 'Diensten' },
  { id: 'media',     groep: 'standaard', label: 'Media',     icoon: 'image',                           title: 'Mediabibliotheek' },
  { id: 'geluiden',  groep: 'standaard', label: 'Geluiden',  icoon: 'volume-2',                        title: 'Geluiden' },
];

function _buildTabs() {
  const container = document.getElementById('dm-section-tabs');
  if (!container) return;
  setTimeout(() => _verzoekenTeller(), 0);   // ná het tekenen van de knoppen
  const activeParent = _tabToParent(_activeTab);
  // Een uitgezette module heeft hier geen tab; zie lib/modules.js.
  const _zichtbareTabs = _DM_TABS.filter(t => window._dmTabAan?.(t.id) !== false);
  // Instellingen staat bovenaan, niet onderaan: onderin overlapt hij met de
  // regie-balk zodra er een akte actief is.
  //
  // Op een telefoon wordt de zijbalk een balk onderin: wat `vast` is staat daar altijd, de rest
  // zit achter Meer. Daarom twee groepen in de pagina; op een breed scherm lossen die op
  // (display: contents) en zet --i alles in de volgorde van _DM_TABS.
  const knop = (t, i) => `
    <button class="dm-tab-btn${t.id === 'instellingen' ? ' dm-tab-btn--settings' : ''}${activeParent === t.id ? ' active' : ''}" data-tab="${t.id}" style="--i:${i * 2}"
      onclick="window.dmPanel.switchTab('${t.id}')" title="${t.title}">
      <span class="dm-tab-icon">${icon(t.icoon, t.cls ? { cls: t.cls } : undefined)}</span>
      <span class="dm-tab-label">${esc(t.label)}</span>
    </button>`;
  const rij = [{ id: 'instellingen', label: 'Instellingen', icoon: 'settings', title: 'Instellingen', groep: '' }, ..._zichtbareTabs];
  const streep = (i) => i > 1 && rij[i].groep !== rij[i - 1].groep ? `<span class="dm-tab-sep" aria-hidden="true" style="--i:${i * 2 - 1}"></span>` : '';
  container.innerHTML = `
    <div class="dm-tabs-vast">${rij.map((t, i) => t.vast ? knop(t, i) : '').join('')}
      <button class="dm-tab-btn dm-tab-meer" type="button" aria-expanded="false" onclick="window._dmTabsMeer()" title="Alle tabbladen">
        <span class="dm-tab-icon">${icon('chevrons-up')}</span><span class="dm-tab-label">Meer</span>
      </button></div>
    <div class="dm-tabs-rest">${rij.map((t, i) => streep(i) + (t.vast ? '' : knop(t, i))).join('')}</div>`;
  _zetTabsUit(false);
  _bewaarLuister();
};

// De lade met de overige tabbladen, alleen op een telefoon.
function _zetTabsUit(open) {
  const bak = document.getElementById('dm-section-tabs');
  if (!bak) return;
  bak.classList.toggle('is-open', !!open);
  const meer = bak.querySelector('.dm-tab-meer');
  meer?.setAttribute('aria-expanded', open ? 'true' : 'false');
  meer?.classList.toggle('active', open || !bak.querySelector(`.dm-tabs-vast [data-tab="${_tabToParent(_activeTab)}"]`));
}
window._dmTabsMeer = () => _zetTabsUit(!document.getElementById('dm-section-tabs')?.classList.contains('is-open'));
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest?.('#dm-section-tabs')) document.getElementById('dm-section-tabs')?.classList.contains('is-open') && _zetTabsUit(false);
});

// ── Tab switching ──

function _switchTab(tab) {
  // Eerst wegbrengen wat er in het oude paneel stond; het nieuwe leest daarna de verse stand.
  const nogBezig = _bewaar.alles();
  _activeTab = tab;
  try { sessionStorage.setItem('dmTab', tab); } catch { /* privémodus */ }
  // Bepaal de parent-tab voor actieve styling
  const parentTab = _tabToParent(tab);
  document.querySelectorAll('.dm-tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === parentTab);
  });
  document.querySelectorAll('.dm-tab-content').forEach(c => {
    // Toon: gevecht-tab voor alles in _GEVECHT_TABS, diensten voor _DIENSTEN_TABS, etc.
    const matchTab = _tabToParent(c.dataset.tab || '') === parentTab
      ? parentTab : c.dataset.tab;
    c.classList.toggle('active', c.dataset.tab === parentTab || c.dataset.tab === tab);
    if (c.dataset.tab !== parentTab && c.dataset.tab !== tab) c.classList.remove('active');
  });
  // Zorg dat alleen de juiste parent-tab-content zichtbaar is
  document.querySelectorAll('.dm-tab-content').forEach(c => {
    c.classList.toggle('active', c.dataset.tab === parentTab);
  });
  _zetTabsUit(false);

  if (nogBezig) nogBezig.then(() => { if (_activeTab === tab) _tekenTab(tab); });
  else _tekenTab(tab);
}

// Op een telefoon is de rij tabjes breder dan het scherm: het tabje waar je bent staat in beeld.
new MutationObserver(() => {
  const rij = document.querySelector('.dm-tab-content.active .dm-subtab-nav'), nu = rij?.querySelector('.dm-subtab-btn.active');
  if (!nu || rij._nu === nu || rij.scrollWidth <= rij.clientWidth) return;
  rij._nu = nu;
  rij.scrollLeft = nu.offsetLeft - rij.offsetLeft - (rij.clientWidth - nu.offsetWidth) / 2;
}).observe(document.getElementById('dm-section-body') || document.createElement('div'), { childList: true, subtree: true });

function _tekenTab(tab) {
  if (tab === 'vanavond')  _renderVanavond();
  if (tab === 'loot')      _renderLoot();
  if (tab === 'rust')      _renderRust();
  if (tab === 'aktes')     _renderAktes();
  if (tab === 'tafels')    _loadAndRenderTafels();
  if (tab === 'geluiden')  _renderGeluiden();
  if (tab === 'berichten') _renderBerichten();
  if (tab === 'verzoeken') _renderVerzoeken();
  if (tab === 'media')     _renderMedia();
  if (tab === 'instellingen') _renderInstellingen();
  if (tab === 'gevecht' || tab === 'monsters' || tab === 'encounters') _renderGevechtEnMonsters(tab);
  if (tab === 'diensten' || _DIENSTEN_TABS.has(tab)) _renderDiensten(tab);
};

// ── Vanavond ──
// Het beginscherm. Hoe het eruitziet staat in vanavond.js; hier alleen het ophalen en de knoppen.
let _vaStand = null;
async function _renderVanavond() {
  const el = _tabEl('vanavond');
  if (!el) return;
  if (!_vaStand) el.innerHTML = _dmLoading();
  const [d, wacht, check, tafels] = await Promise.all([
    api.get('/vanavond').catch(() => null), _verzoekenTelling().catch(() => []),
    api.getChecklist().catch(() => null), api.listTables().catch(() => _tables),
  ]);
  if (_activeTab !== 'vanavond') return;
  if (!d) { el.innerHTML = _dmLoading('Laden lukt niet. Is er verbinding?'); return; }
  _tables = tafels || [];
  _vaStand = { ...d, wacht, check, tafels: _tables, loopt: !!_rbChapter && _rbChapter === d.akte?.key, gevecht: !!_combat?.active,
    briefje: _vaStand?.briefje || null, rust: null, seizoen: _weerSeizoen, herberg: window._dienstNaam?.('herberg') || 'de herberg' };
  _vaTeken();
}
function _vaTeken() {
  const el = _tabEl('vanavond');
  if (el && _vaStand) el.innerHTML = `
    ${_dmTabHead({ icon: 'house', title: 'Vanavond', sub: esc(_vaStand.party?.naam || ''), actions: helpBtn('dm_vanavond') })}
    ${vanavondHtml(_vaStand)}`;
}
// Alles wat je aantikt gooit op dezelfde plek: het briefje.
const _vaBriefje = (kop, tekst) => { _vaStand.briefje = { kop, tekst, vers: true }; _vaTeken(); _vaStand.briefje.vers = false; };
window._va = {
  tafel(id) {
    const t = _tables.find(x => x.id === id);
    if (!t) return;
    const r = window.tafels.rol(t, _tables);
    _vaBriefje(t.name, r.regels.join('\n'));
  },
  naam(g) { _vaBriefje(g === 'm' ? 'Een man' : 'Een vrouw', _naamTrek(g).join(' ')); },
  weer() { _vaBriefje(`Weer in de ${_weerSeizoen.toLowerCase()}`, _weerTrek().join('\n')); },
  // Eerst wat voor rust, dan waar: de tweede tik is de bevestiging, want een rust draai je niet terug.
  rust(soort) { _vaStand.rust = _vaStand.rust === soort ? null : soort; _vaTeken(); },
  async rustNu(waar) {
    const soort = _vaStand.rust;
    _vaStand.rust = null;
    try {
      const r = soort === 'short' ? await api.partyShortRest({ locatie: waar }) : await api.partyLongRest({ locatie: waar });
      window._showToast?.(`${icon('moon')} ${soort === 'short' ? 'Short Rest' : 'Long Rest'} gedaan`);
      window._vervalVraag(r.vervalt, soort === 'short' ? 'rust-kort' : 'rust-lang');
    } catch (e) { window._showToast?.(`${icon('x')} Rusten lukt niet: ${esc(e.message)}`, 5000); }
    _renderVanavond();
  },
  async inspiratie(id, aan) {
    const p = _vaStand.party.leden.find(x => x.id === id);
    try { if (aan) await api.giveInspiration(id); else await api.removeInspiration(id); if (p) p.inspiratie = aan; _vaTeken(); }
    catch (e) { window._showToast?.(`${icon('x')} ${esc(e.message)}`, 5000); }
  },
  async akteSpeel(key) { await window.dmPanel.akteSpeel(key); setTimeout(_renderVanavond, 400); },
  verhaal() { if (!_ladeOpen()) _ladeToggle(); },
  vragen() { _verzoekenSubTab = 'verzoeken'; _switchTab('verzoeken'); },
  gunnen() { _verzoekenSubTab = 'gunnen'; _switchTab('verzoeken'); },
  async buit(id) { try { await _lootVerdelingOpenen([id]); } catch (e) { window._showToast?.(`${icon('x')} ${esc(e.message)}`, 5000); } },
  speler(id) { window.app.switchSection('spelers'); setTimeout(() => window._spelerBlad?.(id), 60); },
};
// Er gebeurde iets bij een speler: bijwerken als dit scherm openstaat, en niet vaker dan nodig.
let _vaTimer = null;
window._vanavondVers = () => {
  if (_activeTab !== 'vanavond' || !_tabEl('vanavond')?.offsetParent || _vaStand?.rust) return;
  clearTimeout(_vaTimer);
  _vaTimer = setTimeout(_renderVanavond, 500);
};

// ── Spreuken ──

function _isHpCampaign() {
  return window.app?.state?.meta?.spellSource === 'wands-wizards';
};

// ── Gevecht & Monsters (gecombineerde tab) ──

let _gevechtSubTab = 'gevecht'; // 'gevecht' | 'monsters' | 'encounters'

function _renderGevechtEnMonsters(subTab) {
  if (subTab && (subTab === 'gevecht' || subTab === 'monsters' || subTab === 'encounters')) _gevechtSubTab = subTab;
  const el = document.querySelector('.dm-tab-content[data-tab="gevecht"]');
  if (!el) return;

  // Verplaats #dm-monsters-content naar de gecombineerde gevecht-tab als dat nog niet zo is
  const monstersEl = document.getElementById('dm-monsters-content');
  if (monstersEl && !el.contains(monstersEl)) el.appendChild(monstersEl);
  const gevechtEl = document.getElementById('dm-gevecht-content');

  // Sub-tab-nav injecteren/bijwerken
  if (!el.querySelector('.dm-subtab-nav')) {
    const nav = document.createElement('div');
    nav.className = 'dm-subtab-nav';
    el.prepend(nav);
  }
  // Zorg dat encounters-div bestaat
  if (!el.querySelector('#dm-encounters-content')) {
    const encDiv = document.createElement('div');
    encDiv.id = 'dm-encounters-content';
    el.appendChild(encDiv);
  }
  const encountersEl = el.querySelector('#dm-encounters-content');

  el.querySelector('.dm-subtab-nav').innerHTML = _subtabNavHtml({
    items: [
      { id: 'gevecht',    label: 'Gevecht',    icoon: 'crossed-swords', cls: 'icon-gi' },
      { id: 'monsters',   label: 'Monsters',   icoon: 'skull' },
      { id: 'encounters', label: 'Encounters', icoon: 'clipboard-list' },
    ],
    actief: _gevechtSubTab,
    klik: (id) => `window.dmPanel.switchTab('${id}')`,
    hulp: 'dm_gevecht',
  });

  // Toon/verberg de juiste sub-content
  if (gevechtEl)   gevechtEl.classList.toggle('hidden',   _gevechtSubTab !== 'gevecht');
  if (monstersEl)  monstersEl.classList.toggle('hidden',  _gevechtSubTab !== 'monsters');
  if (encountersEl)encountersEl.classList.toggle('hidden', _gevechtSubTab !== 'encounters');

  if (_gevechtSubTab === 'encounters') {
    _renderEncounters();
  } else if (_gevechtSubTab === 'gevecht') {
    Promise.all([
      api.listMonsters().then(d => { _monsters = (d.monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl')); }).catch(() => {}),
      api.listEntities('personages').then(list => { _setupPersonages = list || []; }).catch(() => {}),
    ]).then(() => {
      if (_tabToParent(_activeTab) !== 'gevecht') return;
      // Niet-actief gevecht → deelnemers syncen met de actieve groep; actief → alleen HP bijwerken.
      if (!_combat?.active) _syncParty().then(() => _renderGevecht());
      else _syncSpelerHp().then(() => _renderGevecht());
    });
    _renderGevecht();
  } else {
    _loadAndRenderMonsters();
  }
};

// Helper: zoek de juiste container voor een "logische" tab-naam,
// ook als die tab is samengevoegd in een parent-tab of de instellingen-modal.
function _tabEl(name) {
  return document.getElementById(`dm-inst-${name}`)
      || document.getElementById(`dm-diensten-${name}`)
      || document.getElementById(`dm-delen-${name}`)
      || document.querySelector(`.dm-tab-content[data-tab="${name}"]`);
};

// ── De vaste kop van elk dienstpaneel ───────────────────────────────────────
// Elke dienst begint met dezelfde vijf dingen: hoe hij heet, wie hem drijft,
// waar hij staat, hoe hij eruitziet en waarmee hij je begroet. Ze stonden
// alleen overal anders: de herberg noemde zijn NPC "Waard" en de rest
// "Portret"; alleen de herberg had een locatiekaartje; de begroeting zat bij
// drie van de zes; en de kop droeg de Grisburghse naam ("De Gock —
// Instellingen") terwijl de tabbalk allang generiek was.
//
// `sleutel` is het id-voorvoegsel ('hb', 'ts', 'gock', 'ursula', 'tempel',
// 'magizoo'); de opslaanfunctie leest de velden terug met `_dienstKopLees`.
//
// Een kaartje kies je door te typen, net als bij een monster of een afzender —
// niet uit een keuzelijst van honderden namen. Leeg laten betekent hier ook
// écht leeg: met de oude keuzelijst viel een koppeling niet meer weg te halen,
// want een lege keuze viel terug op de opgeslagen waarde.
let _dienstKaartjes = { personages: [], locaties: [] };

function _dienstKopHtml({ sleutel, config = {}, personages = [], locaties = [],
                          naamVoorbeeld = '', groetVoorbeeld = '' }) {
  _dienstKaartjes = { personages, locaties };
  _SVC_BACKDROP[sleutel]?.set(null);
  const alle = [...personages, ...locaties];
  const eig = alle.find(e => e.id === config.imageId) || null;
  const loc = locaties.find(l => l.id === config.locatieId) || null;

  const kaartVeld = (veld, label, lijst, waarde, plaats) => `
    <div class="dm-form-row">
      <label class="dm-form-label" for="${sleutel}-${veld}">${esc(label)}</label>
      <input id="${sleutel}-${veld}" class="dm-input" list="${sleutel}-${veld}-dl" autocomplete="off"
        placeholder="${esc(plaats)}" value="${esc(waarde)}" data-was="${esc((veld === 'locatie' ? loc : eig)?.id || '')}"${
        veld === 'locatie' ? ` onchange="window._dienstEigenaarUitLocatie('${sleutel}')"` : ''}>
      <datalist id="${sleutel}-${veld}-dl">${lijst.map(e =>
        `<option value="${esc(e.name || '')}">${esc(e.data?.role || e.data?.locType || '')}</option>`).join('')}</datalist>
    </div>`;

  return `
    <!-- Geen kop met de naam van de dienst: die staat al in de tabbalk erboven,
         en het boekje hangt daar ook al. Wat hier wél hoort is waar dit blok
         over gaat — het algemene deel, tegenover de diensten eronder. -->
    ${_dienstSectieKop('', 'Algemeen', 'dm_dienst_algemeen')}

    <div class="dm-form-row">
      <label class="dm-form-label" for="${sleutel}-naam">Naam</label>
      <input id="${sleutel}-naam" class="dm-input" value="${esc(config.naam || '')}" placeholder="${esc(naamVoorbeeld)}">
    </div>

    <!-- Eerst wáár het is, dan wie er staat: aan een locatiekaartje hangt vaak
         al een eigenaar (de betrokkenenlijst), dus die hoef je meestal niet
         zelf te kiezen. Wat er automatisch uit komt, kun je overschrijven. -->
    ${kaartVeld('locatie', 'Locatie', locaties, loc?.name || '', 'Zoek de plek…')}
    ${kaartVeld('eigenaar', 'Eigenaar', alle, eig?.name || '', 'Volgt uit de locatie, of kies zelf…')}
    <div id="${sleutel}-kopbeeld">${_dienstKopBeeldHtml(sleutel, config)}</div>

    ${_groetTafelHtml({ sleutel, config, voorbeeld: groetVoorbeeld })}
    ${_groetTafel2Html({ sleutel, config })}`;
}

// Het portret en de plaat, apart: die veranderen als je een eigenaar of een plek kiest, en dan
// hoeft de rest van het formulier niet opnieuw.
function _dienstKopBeeldHtml(sleutel, config = {}) {
  const eig = [..._dienstKaartjes.personages, ..._dienstKaartjes.locaties].find(e => e.id === config.imageId) || null;
  const loc = _dienstKaartjes.locaties.find(l => l.id === config.locatieId) || null;
  return `
    ${eig ? `<div class="dm-form-row"><img class="dm-kop-portret" src="${api.thumbUrl(eig.id)}" alt="" onerror="this.closest('.dm-form-row').remove()"></div>` : ''}
    <!-- De achtergrond komt van het locatiekaartje hierboven; een eigen beeld
         is de uitzondering. Zo is de koppeling ook te zien in plaats van alleen
         opgeslagen: je staat letterlijk in die herberg. -->
    <div class="dm-form-row dm-kop-plaatvak">
      <label class="dm-form-label">Achtergrond</label>
      ${config.backdropId
        ? `<img id="${sleutel}-backdrop-preview" class="dm-kop-plaat" src="${api.fileUrl(config.backdropId)}" alt="" onerror="this.style.display='none'">`
        : `<span id="${sleutel}-backdrop-preview" style="display:none"></span>`}
      ${!config.backdropId && loc ? `<img class="dm-kop-plaat dm-kop-plaat--geleend" src="${api.thumbUrlBreed(loc.id)}" alt="" onerror="this.style.display='none'">` : ''}
      <div class="dm-feature-row" style="gap:6px">
        <button type="button" class="dm-btn dm-btn-ghost" onclick="window._pickServiceBackdrop('${sleutel}')"
          title="Kies of upload een eigen achtergrond uit de mediabibliotheek">${icon('image')} Eigen achtergrond</button>
        ${config.backdropId ? `<button type="button" class="dm-btn dm-btn-ghost"
          onclick="window._dienstBackdropWis('${sleutel}')" title="Terug naar het beeld van het locatiekaartje">${icon('x')} Weghalen</button>` : ''}
      </div>
    </div>`;
}
function _dienstKopBeeld(sleutel, config) {
  const el = document.getElementById(`${sleutel}-kopbeeld`);
  if (el) el.innerHTML = _dienstKopBeeldHtml(sleutel, { ...config, imageId: config.imageId || config.entityId });
}

// Wie hoort er bij deze plek? Een locatiekaartje draagt een lijst betrokkenen
// met hun rol; degene met een rol als waard, eigenaar of uitbater is de baas.
// Staat er niemand met zo'n rol, dan de eerste die er staat.
const _BAAS_ROL = /verkoper|eigenaar|waard|uitbater|baas|beheerder|handelaar|smid|priester/i;

function _eigenaarVanLocatie(loc) {
  let rijen = loc?.data?.betrokkenen;
  if (typeof rijen === 'string') { try { rijen = JSON.parse(rijen); } catch { rijen = []; } }
  if (!Array.isArray(rijen)) rijen = [];
  rijen = rijen.filter(r => r && (r.naam || r.id));
  if (!rijen.length && (loc?.data?.eigenaar || '').trim()) {
    return { naam: loc.data.eigenaar.trim(), id: loc.data.eigenaarId || '' };
  }
  const metRol = rijen.find(r => _BAAS_ROL.test(r.rol || ''));
  return metRol || rijen[0] || null;
}

// Vul de eigenaar aan zodra er een locatie gekozen is en het veld nog leeg is.
// Staat er al iemand, dan blijft die staan: dat is de handmatige keuze.
window._dienstEigenaarUitLocatie = (sleutel) => {
  const eigEl = document.getElementById(`${sleutel}-eigenaar`);
  if (!eigEl || eigEl.value.trim()) return;
  const naam = (document.getElementById(`${sleutel}-locatie`)?.value || '').trim().toLowerCase();
  if (!naam) return;
  const loc = _dienstKaartjes.locaties.find(l => (l.name || '').toLowerCase() === naam);
  const baas = loc && _eigenaarVanLocatie(loc);
  if (!baas) return;
  // Alleen invullen als het ook echt een kaartje is dat we kennen.
  const kaart = [..._dienstKaartjes.personages, ..._dienstKaartjes.locaties]
    .find(e => e.id === baas.id || (e.name || '').toLowerCase() === (baas.naam || '').toLowerCase());
  if (!kaart) return;
  eigEl.value = kaart.name;
  eigEl.classList.add('is-afgeleid');
  eigEl.title = `Overgenomen van ${loc.name}. Typ een andere naam om het te overschrijven.`;
};

// Leest de vaste kopvelden terug. Een getypte naam die geen kaartje is laat de
// koppeling leeg — hetzelfde als bij het menu van de herberg.
function _dienstKopLees(sleutel) {
  // Een getypte naam die we niet kennen is half werk en geen besluit: het veld wordt rood en de
  // koppeling die er was blijft staan. Leeg is wél een besluit.
  const idVan = (veld, lijst) => {
    const el = document.getElementById(`${sleutel}-${veld}`);
    const n = (el?.value || '').trim().toLowerCase();
    const raak = n ? lijst.find(e => (e.name || '').toLowerCase() === n) : null;
    el?.classList.toggle('dm-input--err', !!n && !raak);
    if (raak && el) el.dataset.was = raak.id;
    return !n ? '' : raak ? raak.id : (el.dataset.was || '');
  };
  return {
    naam:         document.getElementById(`${sleutel}-naam`)?.value.trim() || '',
    groetTafelId:  document.getElementById(`${sleutel}-groettafel`)?.value || '',
    ...(document.getElementById(`${sleutel}-groettafel2`) ? { groetTafel2Id: document.getElementById(`${sleutel}-groettafel2`).value } : {}),
    imageId:      idVan('eigenaar', [..._dienstKaartjes.personages, ..._dienstKaartjes.locaties]),
    locatieId:    idVan('locatie', _dienstKaartjes.locaties),
  };
}

// De opslaanknop van een dienst: overal dezelfde knop, met zijn naam erop.
// De opslaanknop hoort onderaan het formulier te staan, met een streep erboven
// zodat je ziet dat dit het einde is. Hij stond als gewone veldrij tussen de
// andere, en bij een dienst met een sectie eronder (adoptie, strijdperk) kwam
// hij dus middenin te hangen. `dm-dienst-opslaan` maakt hem vindbaar voor Ctrl+S.
// ── Ctrl+S bewaart wat er openstaat ─────────────────────────────────────────
// Elk formulier in de meesterkamer heeft onderaan een opslaanknop, en die zoek
// je met de muis terwijl je handen op het toetsenbord liggen. Ctrl+S (of ⌘S)
// drukt de zichtbare opslaanknop in van het paneel waar je in staat — en houdt
// de browser tegen, die anders de pagina wil opslaan.
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 's' && ev.key !== 'S') return;
  if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.shiftKey) return;
  // Alleen in de meesterkamer, en alleen als er iets te bewaren is.
  const paneel = document.querySelector('#modal-overlay.active .dm-dienst-opslaan, #modal-overlay.active [data-opslaan]')
    || [...document.querySelectorAll('.dm-tab-content:not([hidden]) .dm-dienst-opslaan')]
         .find(b => b.offsetParent !== null);
  if (paneel) { ev.preventDefault(); paneel.click(); return; }
  // Wat zichzelf bewaart heeft geen knop; Ctrl+S brengt het dan meteen weg.
  if (![...document.querySelectorAll('[data-bewaar]')].some(m => m.closest('.dm-tab-content')?.offsetParent)) return;
  ev.preventDefault();
  _bewaar.alles();
});

// Elk paneel bewaart zichzelf zodra je een veld verlaat (bewaren.js). Wat er overblijft van de
// opslaanknop is een regeltje dat zegt dat het gelukt is.
function _bewaarMerk(naam) {
  return `<div class="dm-bewaard" data-bewaar="${naam}" role="status"></div>`;
}
const _bewaar = maakBewaarder({
  meld(naam, stand, merk, fout) {
    const el = merk?.isConnected ? merk : document.querySelector(`[data-bewaar="${naam}"]`);
    if (stand === 'fout') window._showToast?.(`${icon('x')} Niet bewaard: ${esc(fout?.message || 'geen verbinding')}`, 5000);
    if (!el) return;
    el.dataset.stand = stand;
    el.innerHTML = stand === 'bezig' ? 'Bewaren…'
      : stand === 'klaar' ? `${icon('check')} Bewaard`
      : `${icon('x')} Niet bewaard <button type="button" class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._bewaarNu('${escArg(naam)}')">Opnieuw proberen</button>`;
    clearTimeout(el._t);
    if (stand === 'klaar') el._t = setTimeout(() => { el.innerHTML = ''; delete el.dataset.stand; }, 2600);
  },
});
window._bewaarNu = (naam) => _bewaar.nu(naam);
// Iets wat zichzelf invult (een gekozen plaat, een weggehaald drankje) meldt zich hier.
const _bewaarRaak = (naam) => _bewaar.raak(naam, document.querySelector(`[data-bewaar="${naam}"]`));

// Het merk dat bij dit veld hoort. Eerst het blok dat er zelf een heeft: in Instellingen staan
// er drie in één paneel. Anders het dichtstbijzijnde blok waar er ergens een in zit.
function _merkBij(el) {
  for (let b = el?.parentElement; b; b = b.parentElement) {
    const m = b.querySelector(':scope > [data-bewaar]');
    if (m) return m;
    if (b.classList.contains('dm-tab-content')) break;
  }
  for (let b = el?.parentElement; b; b = b.parentElement) {
    const m = b.querySelector('[data-bewaar]');
    if (m) return m;
    if (b.classList.contains('dm-tab-content')) return null;
  }
  return null;
}
function _bewaarLuister() {
  const kamer = document.getElementById('section-meesterkamer');
  if (!kamer || kamer._bewaart) return;
  kamer._bewaart = true;
  const eerst = (e) => { const m = _merkBij(e.target); if (m) _bewaar.nul(m.dataset.bewaar, m); };
  kamer.addEventListener('focusin', eerst, true);
  kamer.addEventListener('pointerdown', eerst, true);
  kamer.addEventListener('change', (e) => { const m = _merkBij(e.target); if (m) _bewaar.raak(m.dataset.bewaar, m); });
  // Weg uit de app, of een ander scherm open: wat er staat gaat nu mee.
  document.addEventListener('visibilitychange', () => { if (document.hidden) _bewaar.alles(); });
}

// Wat er na het bewaren van een dienst bijgewerkt moet zijn: de gegevens in de app, de namen in
// het menu en het portret en de plaat in het paneel. Zonder hertekening, want je kunt al in
// het volgende veld staan.
async function _bewaarMeta(sleutel, dienst) {
  const m = await api.meta();
  if (window.app?.state) window.app.state.meta = m;
  window.app?.applyAppMeta?.();
  window._zetDienstLabels?.();
  if (sleutel) _dienstKopBeeld(sleutel, m[dienst] || {});
}

// De achtergrond bij het opslaan: `null` betekent dat de DM hem niet heeft
// aangeraakt (de opgeslagen waarde blijft), `''` dat hij hem heeft weggehaald.
function _dienstBackdropUit(sleutel, config = {}) {
  const pend = _SVC_BACKDROP[sleutel]?.get?.();
  return pend === null || pend === undefined ? (config.backdropId || '') : pend;
}

window._dienstBackdropWis = (sleutel) => {
  _SVC_BACKDROP[sleutel]?.set('');
  const el = document.getElementById(`${sleutel}-backdrop-preview`);
  if (el && el.tagName === 'IMG') { el.style.display = 'none'; el.removeAttribute('src'); }
  _bewaarRaak(_DIENST_VAN[sleutel]);
};
// Welk paneel hoort bij welk voorvoegsel.
const _DIENST_VAN = { hb: 'herberg', ts: 'tweespalt', gock: 'gock', magizoo: 'magizoo', ursula: 'ursula', woek: 'woekeraar' };

// ── Een bedrag invoeren ─────────────────────────────────────────────────────
// Drie vakjes met de muntafkortingen erboven, zoals de gedeelde beurs. De
// prijzen van diensten stonden door elkaar: de herberg had een vrij tekstveld
// ("1 fl."), de andere diensten één getal in florinden, en een drankje aan de
// tap weer tekst. Wie geen florinden rekent kon in die tweede vorm niets kwijt.
//
// Wat eruit komt is de notatie die de server toch al leest: "2 fl 3 kn 4 cl".
// Eén veld, zoals elk ander bedrag in de app: "2,50" of "5 gp 2 sp". Drie
// vakjes naast elkaar waren drie keer klikken voor één prijs, en ze weken af
// van de winkel en de loot.
function _bedragVeldHtml(id, waarde = '', { label = 'Prijs', klasse = 'dm-input' } = {}) {
  const n = window._muntNamen();
  return `<div class="dm-form-row">
    <label class="dm-form-label" for="${id}">${esc(label)}</label>
    <input id="${id}" class="${klasse}" value="${esc(_bedragTekst(waarde))}" placeholder="2,50"
      title="Eén bedrag met een komma (2,50 = 2 ${esc(n.fl)} en 5 ${esc(n.kn)}), of in munten: 5 gp 2 sp">
  </div>`;
}

// Een prijs staat soms als tekst ("2 kn") en soms als muntobject ({fl,kn,cl}) —
// de diensten bewaren het tweede omdat de server ermee rekent. Het veld toont
// altijd hetzelfde: één leesbaar bedrag.
// Centelingen terug naar munten, zodat een bedrag uit de server in hetzelfde
// veld past als elk ander bedrag in de app.
function _clNaarMunten(cl) {
  const t = Math.max(0, Math.round(Number(cl) || 0));
  return { fl: Math.floor(t / 100), kn: Math.floor((t % 100) / 10), cl: t % 10 };
}

function _bedragTekst(waarde) {
  if (!waarde) return '';
  if (typeof waarde === 'string') return waarde;
  const d = [waarde.fl && `${waarde.fl} fl`, waarde.kn && `${waarde.kn} kn`, waarde.cl && `${waarde.cl} cl`];
  return d.filter(Boolean).join(' ');
}

// En terug naar munten, voor de diensten die met een object rekenen. Dezelfde
// notaties die `parsePrijs` op de server aankan: "2,50", "5 gp 2 sp", "3 fl".
function _bedragLeesMunten(id) {
  return _bedragUitTekst(document.getElementById(id)?.value || '');
}

// Ook de spelerskant vraagt om een bedrag — de woekeraar leent op verzoek. Die
// riep dit veld aan via `window`, waar het nooit stond, en viel daardoor altijd
// terug op één kaal getal in centelingen: precies de notatie die we overal
// anders juist vermijden. Eén veld, twee kanten van de tafel.
window._bedragVeldHtml  = _bedragVeldHtml;
window._bedragLeesMunten = _bedragLeesMunten;

function _bedragUitTekst(tekst) {
  const uit = { fl: 0, kn: 0, cl: 0 };
  const rauw = String(tekst || '').trim();
  if (!rauw) return uit;
  const komma = rauw.replace(/\s+/g, '').match(/^(\d+)[.,](\d{1,2})$/);
  if (komma) {
    const totaal = parseInt(komma[1]) * 100 + parseInt(komma[2].padEnd(2, '0'));
    return { fl: Math.floor(totaal / 100), kn: Math.floor((totaal % 100) / 10), cl: totaal % 10 };
  }
  const re = /(\d+)\s*(fl|kn|cl|gp|sp|cp)\.?/gi;
  let m, raak = false;
  while ((m = re.exec(rauw)) !== null) {
    raak = true;
    const v = parseInt(m[1], 10) || 0, u = m[2].toLowerCase();
    if (u === 'fl' || u === 'gp') uit.fl += v;
    else if (u === 'kn' || u === 'sp') uit.kn += v;
    else uit.cl += v;
  }
  // Een kaal getal is de hoofdmunt: "25" betekent 25 florinden, zoals het veld
  // er vroeger uitzag toen er (fl) achter het label stond.
  if (!raak && /^\d+$/.test(rauw)) uit.fl = parseInt(rauw, 10) || 0;
  return uit;
}



// Terug naar de notatie die de server leest. Leeg bij nul, zodat "gratis" ook
// echt leeg blijft staan en niet als "0 fl" wordt bewaard.
function _bedragLees(id) {
  return (document.getElementById(id)?.value || '').trim();
}

// Een kopje binnen een dienstpaneel: het algemene deel bovenaan, en daaronder
// wat die dienst zélf aanbiedt (overnachten, aan de tap, het strijdperk…). Zo
// is te zien waar het ene ophoudt en het andere begint.
// Zonder icoon: de kop moet links uitlijnen met de labels eronder, en een
// icoon ervoor duwt het woord ruim twintig pixels op. `ic` blijft in de
// aanroepen staan — het zegt waar de sectie over gaat, en een latere weergave
// (een strook, een tabblad) kan hem alsnog gebruiken.
// Een deelfunctie die uitstaat verdwijnt niet spoorloos: dan zoek je je rot
// naar waar de tap gebleven is. Er blijft één regel staan die zegt waar je hem
// weer aanzet.
function _deelUitHtml(titel) {
  return `<div class="dm-deel-uit">
    ${icon('eye-off')} <strong>${esc(titel)}</strong> staat uit voor deze campagne —
    aan te zetten bij Instellingen → Campagnes en modules.
  </div>`;
}

function _dienstSectieKop(ic, titel, hulp = '') {
  return `<div class="dm-subgroep-label dm-dienst-kop">${esc(titel)}${
    hulp ? `<span class="dm-sectie-hulp">${helpBtn(hulp)}</span>` : ''}</div>`;
}

// ── De begroeting van een dienst ────────────────────────────────────────────
// Een dienst wijst een **tafel** aan; die tafel leeft in het Tafels-tabblad,
// met dezelfde bewerkmodus en in dezelfde database als alle andere tafels.
// Eerder stond hier een eigen lijstje met eigen knoppen — een tweede soort
// tafel naast de echte, die je nergens anders kon hergebruiken of wegen.
//
// De speler krijgt niet de tafel maar de regels ervan (de server lost hem op
// bij het ophalen van meta); daar kiest zijn scherm er per bezoek een uit.
// Een tafel koppelen: één veld met een keuzelijst, Nieuw en Bewerken. De
// begroeting was de eerste die dit kreeg; de tidbits van de detective werken op
// dezelfde manier (een voorraad regels waaruit er één gekozen wordt), dus
// krijgen ze hetzelfde veld in plaats van een eigen tekstvak met regels.
function _tafelVeldHtml({ id, label, gekozen = '', leeg = '— Geen —', nieuw = '', bewerk = '' }) {
  const tafels = (_tables || []).filter(t => t.type !== 'combined' || (t.delen || []).length);
  const opties = [`<option value="">${esc(leeg)}</option>`]
    .concat(tafels.map(t => `<option value="${esc(t.id)}"${gekozen === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`));
  return `
    <div class="dm-form-row">
      <label class="dm-form-label" for="${id}">${esc(label)}</label>
      <div class="dm-feature-row" style="gap:6px;flex:1;min-width:0">
        <select id="${id}" class="dm-select" style="flex:1;min-width:0">${opties.join('')}</select>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="${nieuw}" title="Maak hier een tafel voor">${icon('plus')} Nieuw</button>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="${bewerk}" title="Deze tafel openen in het Tafels-tabblad">${icon('pencil')} Bewerken</button>
      </div>
    </div>`;
}

// Een dienst die twee dingen doet begroet je twee keer: de waard die roddels
// vertelt zegt iets anders dan de waard die inschenkt. Hier staat welk tweede
// ding dat is en hoe het heet; wie geen tweede tafel kiest houdt één
// begroeting voor allebei.
const _TWEEDE_FUNCTIE = {
  hb:        { deel: 'herberg-tap',     label: 'Aan de tap' },
  tempel:    { deel: 'tempel-eden',     label: 'Eden en vloeken' },
  ts:        { deel: 'gokhuis-arena',   label: 'Het strijdperk' },
  magizoo:   { deel: 'magizoo-adoptie', label: 'Adoptie' },
  gock:      { deel: 'gock-geruchten',  label: 'Geruchten' },
};

// De tweede begroetingstafel. Staat er alleen als deze dienst echt twee dingen
// doet én het tweede deel aanstaat — anders beloof je een keuze die nergens
// uitkomt.
function _groetTafel2Html({ sleutel, config = {} }) {
  const tweede = _TWEEDE_FUNCTIE[sleutel];
  if (!tweede || !window._deelAan?.(tweede.deel)) return '';
  const gekozen = config.groetTafel2Id || '';
  const tafels = (_tables || []).filter(t => t.type !== 'combined' || (t.delen || []).length);
  const opties = ['<option value="">— Dezelfde als hierboven —</option>']
    .concat(tafels.map(t => `<option value="${esc(t.id)}"${gekozen === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`));
  return `
    <div class="dm-form-row">
      <label class="dm-form-label" for="${sleutel}-groettafel2">Begroeting bij <em>${esc(tweede.label)}</em></label>
      <div class="dm-feature-row" style="gap:6px;flex:1;min-width:0">
        <select id="${sleutel}-groettafel2" class="dm-select" style="flex:1;min-width:0">${opties.join('')}</select>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="window._groetTafelNieuw('${sleutel}')" title="Maak een tafel voor deze begroeting">${icon('plus')} Nieuw</button>
      </div>
    </div>`;
}

function _groetTafelHtml({ sleutel, config = {}, voorbeeld = '' }) {
  const gekozen = config.groetTafelId || '';
  const tafels = (_tables || []).filter(t => t.type !== 'combined' || (t.delen || []).length);
  const opties = ['<option value="">— Geen begroeting —</option>']
    .concat(tafels.map(t => `<option value="${esc(t.id)}"${gekozen === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`));
  const oud = !gekozen && config.groet ? config.groet : '';
  return `
    <div class="dm-form-row">
      <label class="dm-form-label" for="${sleutel}-groettafel">Begroeting (tafel)</label>
      <div class="dm-feature-row" style="gap:6px;flex:1;min-width:0">
        <select id="${sleutel}-groettafel" class="dm-select" style="flex:1;min-width:0">${opties.join('')}</select>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="window._groetTafelNieuw('${sleutel}')" title="Maak een tafel voor deze begroeting">${icon('plus')} Nieuw</button>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
          onclick="window._groetTafelBewerk('${sleutel}')" title="Deze tafel openen in het Tafels-tabblad">${icon('pencil')} Bewerken</button>
      </div>
    </div>${oud ? `
    <!-- Wát een begroetingstafel is staat in het boekje van deze dienst; dat
         hoeft niet onder elk veld te staan. Wat hier wél blijft is de melding
         dat er nog een oude, vaste begroeting ligt — dat is geen uitleg maar
         een stand van zaken, en zonder die regel zou je niet weten waarom je
         spelers steeds dezelfde zin horen. -->
    <span class="dm-hint" style="font-size:11px;display:block;margin:-4px 0 4px">
      <strong>Nu nog vast:</strong> „${esc(oud)}“ — kies of maak een tafel om te variëren.
    </span>` : ''}`;
}

// Een nieuwe tafel voor deze dienst: meteen aangemaakt, gekoppeld en geopend in
// het Tafels-tabblad. Zo hoef je niet eerst ergens anders iets te maken om hier
// iets te kunnen kiezen.
window._groetTafelNieuw = async (sleutel) => {
  const naam = (document.getElementById(`${sleutel}-naam`)?.value || '').trim();
  try {
    const tafel = await api.post('/tables', {
      name: `Begroeting — ${naam || sleutel}`, type: 'simple',
      entries: ['Welkom, {naam}.'],
    });
    _tables = await api.listTables().catch(() => _tables);
    const sel = document.getElementById(`${sleutel}-groettafel`);
    if (sel) {
      sel.insertAdjacentHTML('beforeend', `<option value="${esc(tafel.id)}">${esc(tafel.name)}</option>`);
      sel.value = tafel.id;
    }
    window._groetTafelBewerk(sleutel);
  } catch (e) { alert('Tafel maken mislukt: ' + e.message); }
};

// Bewerken gebeurt waar tafels bewerkt worden. Twee editors voor hetzelfde ding
// lopen uiteen; één plek betekent dat een gewogen tafel of een combinatie hier
// vanzelf ook werkt.
window._groetTafelBewerk = (sleutel) => {
  const id = document.getElementById(`${sleutel}-groettafel`)?.value;
  if (!id) { alert('Kies eerst een tafel, of maak er een.'); return; }
  // Onthouden waar we vandaan komen: na opslaan of annuleren hoor je terug te
  // zijn bij de dienst, niet achter te blijven in het Tafels-tabblad.
  _tafelTerugNaar = _dienstenSubTab;
  window.dmPanel.switchTab('tafels');
  setTimeout(() => { try { window.dmPanel.tabelEdit(id); } catch {} }, 160);
};

// Welke dienst de tafel-editor opende (leeg = gewoon het Tafels-tabblad).
let _tafelTerugNaar = '';
function _tafelTerug() {
  if (!_tafelTerugNaar) return false;
  const terug = _tafelTerugNaar;
  _tafelTerugNaar = '';
  window.dmPanel.switchTab(terug);
  return true;
}



// ── Gouden standaard: één subtab-balk ──
//
// Er waren drie smaken: Gevecht en Diensten tekenden icoon-only knoppen met de
// naam alleen in de tooltip (en Diensten had als enige geen hulpknop),
// Instellingen zette er labels bij. Wie de Meesterkamer doorloopt ziet dan drie
// keer iets anders voor hetzelfde ding. Dit is nu de enige plek waar zo'n balk
// wordt gebouwd.
//
// `hulp` is de sleutel van de hulptekst die bij het áctieve subtabje hoort; er
// komt geen knop als er geen tekst achter zit (`_heeftHelp`), want een boekje
// dat een leeg venster opent is erger dan geen boekje.
function _subtabNavHtml({ items, actief, klik, hulp = '' }) {
  // `ruwLabel` laat een tabje zijn eigen opmaak meegeven — nodig voor de
  // penning met het aantal verzoeken. Zonder die vlag wordt er ge-escaped,
  // zoals het hoort.
  const knop = (t) => `
    <button class="dm-subtab-btn${t.id === actief ? ' active' : ''}" data-subtab="${esc(t.id)}"
      onclick="${klik(t.id)}" title="${esc(t.title || (t.ruwLabel ? t.id : t.label))}">
      ${icon(t.icoon, t.cls ? { cls: t.cls } : undefined)}<span>${t.ruwLabel ? t.label : esc(t.label)}</span>
    </button>`;
  const boekje = hulp && window._heeftHelp?.(hulp) ? (window._helpBtn?.(hulp) ?? '') : '';
  return `${items.map(knop).join('')}<span class="dm-subtab-hulp">${boekje}</span>`;
}

// ── Gouden standaard: uniforme tab-kop + laad-state ──
// Elke meesterkamer-tab begint met _dmTabHead(...). Acties (help-knop) staan
// altijd rechts; gebruik geen ad-hoc inline-flex wrappers meer.
function _dmTabHead({ icon: ic, title, sub = '', actions = '' } = {}) {
  return `<div class="dm-tab-head">
    ${ic ? `<span class="dm-tab-head-icon">${icon(ic)}</span>` : ''}
    <span class="dm-tab-head-title">${title}</span>
    ${sub ? `<span class="dm-tab-head-sub">${sub}</span>` : ''}
    ${actions ? `<span class="dm-tab-head-actions">${actions}</span>` : ''}
  </div>`;
}
function _dmLoading(text = 'Laden…') {
  return `<div class="dm-feature-section">${window._overgang.skelet.regels(6, text)}</div>`;
}

// ── Diensten (Herberg + Tweespalt + Gock gecombineerd) ──

const _DIENST_HULP = { tweespalt: 'dm_gokhuis', gock: 'dm_detective', ursula: 'dm_waarzegger' };
let _dienstenSubTab = 'herberg'; // 'herberg' | 'tweespalt' | 'gock'

async function _renderDiensten(subTab) {
  if (subTab && _DIENSTEN_TABS.has(subTab)) _dienstenSubTab = subTab;
  const el = document.querySelector('.dm-tab-content[data-tab="diensten"]');
  if (!el) return;
  // De begroetingen hangen aan tafels, dus die lijst moet er zijn voordat een
  // dienstpaneel zijn keuzelijst tekent. Hij werd alleen geladen als je het
  // Tafels-tabblad had bezocht.
  if (!_tables.length) { try { _tables = await api.listTables(); } catch {} }

  // Sub-tab-nav
  if (!el.querySelector('.dm-subtab-nav')) {
    const nav = document.createElement('div');
    nav.className = 'dm-subtab-nav';
    el.prepend(nav);
  }
  // Dezelfde modules als de zijbalk: een dienst die uit staat heeft ook geen
  // instelvenster nodig. "Toegang per groep" blijft altijd staan.
  // De namen hier zijn de **soort** dienst, niet hoe één campagne hem noemt:
  // "Gokhuis", niet "De Tweespalt". Wat de spelers zien staat in de campagne
  // (meta), en dit paneel staat ook in campagnes waar dat huis anders heet.
  // Facties is de uitzondering: dát label stelt de DM zelf in.
  const _dienstNav = window._dienstSorteer([
    { id: 'markt',     label: 'Markt',       icoon: 'store',      key: 'markt' },
    { id: 'herberg',   label: 'Herberg',     icoon: 'beer',       key: 'herberg' },
    // Meervoud: een campagne heeft er zelden één, en het paneel gaat over alle
    // goden en hun altaren samen.
    { id: 'tempel',    label: 'Tempels',     icoon: 'church',     key: 'tempel' },
    { id: 'facties',   get label() { return window._factiesLabel(); }, icoon: 'landmark', key: 'facties' },
    { id: 'tweespalt', label: 'Gokhuis',     icoon: 'dice', cls: 'icon-gi', key: 'tweespalt' },
    { id: 'gock',      label: 'Detective',   icoon: 'search',     key: 'gock' },
    { id: 'ursula',    label: 'Waarzegger',  icoon: 'sparkles',   key: 'ursula' },
    { id: 'magizoo',   label: 'Magizoöloog', icoon: 'paw-print',  key: 'magizoo' },
    // Heette 'schulden', naar het register dat erin staat. Maar elke andere
    // tab heet naar de dienst — en de filterregel hieronder vergelijkt het id
    // met `verborgen.secties`, waar 'woekeraar' in staat. Met de oude naam
    // bleef de tab dus ook staan als de dienst uit was.
    { id: 'woekeraar', label: 'Geldschieter',   icoon: 'coins',      key: 'woekeraar' },
    { id: 'toegang',   label: 'Toegang',     icoon: 'lock', altijd: true, title: 'Toegang per groep', key: 'toegang' },
  ]).filter(d => d.altijd || !(window._verborgen?.secties || []).includes(d.id));
  el.querySelector('.dm-subtab-nav').innerHTML = _subtabNavHtml({
    items: _dienstNav,
    actief: _dienstenSubTab,
    klik: (id) => `window.dmPanel.switchTab('${id}')`,
    // Drie subtabs heten naar hun dienst in de code (tweespalt, gock, ursula),
    // maar hun boekje naar wat het ís. Zonder deze vertaling vroeg de balk om
    // `dm_tweespalt` — dat niet bestaat — en stond er bij die drie geen knop.
    hulp: _DIENST_HULP[_dienstenSubTab] || `dm_${_dienstenSubTab}`,
  });

  // Gooi de legacy tab-content divs om naar sub-divs binnen #diensten
  ['herberg','tweespalt','gock','ursula','tempel','facties','magizoo','markt','woekeraar','toegang'].forEach(name => {
    let legacy = document.querySelector(`.dm-tab-content[data-tab="${name}"]`);
    if (legacy && legacy.closest('.dm-tab-content[data-tab="diensten"]') == null) {
      el.appendChild(legacy);
    }
  });

  // Toon alleen de actieve subtab
  ['herberg','tweespalt','gock','ursula','tempel','facties','magizoo','markt','woekeraar','toegang'].forEach(name => {
    const div = el.querySelector('.dm-tab-content[data-tab="' + name + '"]');
    if (div) div.classList.toggle('active', name === _dienstenSubTab);
  });

  if (_dienstenSubTab === 'herberg')   _renderHerbergSettings();
  if (_dienstenSubTab === 'tweespalt') _renderTweespaltDM();
  if (_dienstenSubTab === 'gock')      _renderGockSettings();
  if (_dienstenSubTab === 'ursula')    _renderUrsulaSettings();
  if (_dienstenSubTab === 'tempel')    _renderTempelSettings();
  if (_dienstenSubTab === 'facties')   _renderFactiesSettings();
  if (_dienstenSubTab === 'magizoo')   _renderMagizooSettings();
  if (_dienstenSubTab === 'markt')     _renderMarktSettings();
  if (_dienstenSubTab === 'woekeraar') _renderSchulden();
  if (_dienstenSubTab === 'toegang')   _renderDienstenToegang();
};

// ── Aktes — voorbereiding & regie (verhuisd vanuit het Logboek) ──
async function _renderAktes(preserveScroll = false) {
  const el = _tabEl('aktes');
  if (!el) return;
  // Bewaar de scrollpositie bij in-place herrenders (akte-zichtbaarheid togglen of een
  // akte open/dicht klappen) zodat de DM niet naar boven springt. Vóór de loader
  // vastleggen — die krimpt de inhoud en reset scrollTop anders al.
  const scroller = document.getElementById('dm-section-body');
  const savedScroll = preserveScroll && scroller ? scroller.scrollTop : null;
  el.innerHTML = _dmLoading();

  // Archief-data + meta laden zodat de regie-script-secties werken (ook zonder
  // dat het Logboek bezocht is). Helpers staan in render-archief.js.
  let archief = {};
  try { const r = await window._loadAkteData?.(); archief = r?.archiefData || {}; } catch {}
  const meta = window.app?.state?.meta || {};
  const hk   = meta.hoofdstukken || {};
  const cv   = archief.chapterVisibility || {};
  const grp  = window._activeGroupId || null;
  const grpName = window._groups?.find(g => g.id === grp)?.name || null;

  // Re-render-hook zodat de bestaande akte-functies deze tab verversen.
  window._onAkteBeheerChange = () => { if (_activeTab === 'aktes') _renderAktes(true); };

  const aktes = Object.entries(hk)
    .filter(([, v]) => (v.num ?? 99) < 90)
    .sort((a, b) => (a[1].num || 99) - (b[1].num || 99));

  el.innerHTML = `
    ${_dmTabHead({
      icon: 'clipboard-list', title: 'Aktes', sub: 'voorbereiding & regie',
      actions: `
        <!-- Vlak voor je een akte start: staat alles klaar? Hier en niet op
             elke akterij, want het gaat over de avond en niet over één akte. -->
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.checklist()" title="Loop na of alles klaarstaat voor vanavond">${icon('check-circle')} Klaar om te spelen?</button>
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.sheetsPrint()" title="Printbare character sheets van de actieve groep">${icon('scroll-text')} Sheets</button>
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.akteImport()" title="Importeer een Obsidian-hoofdstuk (.md) als regie-script">${icon('upload')} Importeer</button>
        <button class="dm-btn dm-btn-primary dm-btn-sm" onclick="window.dmPanel.akteNieuw()" title="Nieuwe akte">${icon('plus')} Nieuwe akte</button>
        ${helpBtn('dm_aktes')}`,
    })}
    <div class="dm-feature-section">
      ${aktes.length === 0
        ? '<p class="dm-hint" style="opacity:.7">Nog geen aktes. Maak er een aan met „Nieuwe akte".</p>'
        : aktes.map(([ch, info]) => {
            const hidden = grp && cv[grp]?.[ch] === false;
            const open   = _akteOpen.has(ch);
            return `
            <div class="dm-akte-card${hidden ? ' dm-akte-card--hidden' : ''}">
              <div class="dm-akte-card-head" onclick="window.dmPanel.akteToggle('${escArg(ch)}')">
                <span class="dm-akte-num">Akte ${esc(String(info.num ?? '?'))}</span>
                <span class="dm-akte-title">${esc(info.title || ch)}</span>
                ${info.dag ? `<span class="dm-akte-dag">${esc(info.dag)}</span>` : ''}
                <span class="dm-akte-toggle">${open ? '▾' : '▸'}</span>
              </div>
              <div class="dm-akte-actions">
                <button class="dm-btn dm-btn-sm dm-btn-icon" onclick="window.dmPanel.akteSpeel('${escArg(ch)}')" title="Speel akte — laad de regie-balk">${icon('play')}</button>
                <!-- Schrijven is sinds de akte-tekst de meest gebruikte actie op
                     deze rij; hij zat twee niveaus diep (uitklappen, scrollen). -->
                <button class="dm-btn dm-btn-sm dm-btn-icon" onclick="window._akteSchrijf('${escArg(ch)}')" title="Schrijven — de tekst van deze akte">${icon('feather')}</button>
                <!-- Een veer én een potlood naast elkaar lazen allebei als
                     "bewerken". De veer is de tékst, dit zijn de eigenschappen
                     van de akte — dus een tandwiel, zoals overal in de app. -->
                <button class="dm-btn dm-btn-sm dm-btn-icon" onclick="window.dmPanel.akteBewerk('${escArg(ch)}')"
                  title="Akte-instellingen — nummer, dag, titel, banner, spelerssamenvatting, documenten, monsters en bereikbaarheid">${icon('settings')}</button>
                ${grp ? `<button class="dm-btn dm-btn-sm dm-btn-icon${hidden ? ' dm-btn-danger-sm' : ''}"
                  onclick="window.dmPanel.akteVisToggle('${escArg(ch)}',${hidden})"
                  title="${hidden ? 'Akte verborgen voor ' + esc(grpName) + ' — klik om te tonen' : 'Akte zichtbaar voor ' + esc(grpName) + ' — klik om te verbergen'}">
                  ${hidden ? icon('lock') : icon('eye')}</button>` : ''}
              </div>
              ${open ? `
                <div class="dm-akte-script logboek-chapter-script" id="logboek-script-section-${esc(ch)}">${(window._akteScriptHtml ? window._akteScriptHtml(ch) : '')}</div>
                ${_akteVerslagenHtml(ch, archief)}` : ''}
            </div>`;
          }).join('')}
    </div>`;

  // Herstel de scrollpositie na een in-place herrender (zie preserveScroll hierboven).
  if (savedScroll != null && scroller) scroller.scrollTop = savedScroll;
};

// Sessieverslagen van deze akte. Stonden alleen in het Logboek, waardoor je
// voor het voorbereiden van een akte tussen twee schermen heen en weer moest.
// Het Logboek is nu puur het overzicht dat de spelers na afloop zien.
function _akteVerslagenHtml(ch, archief) {
  const entries = (archief?.sessieLog || [])
    .filter(e => e.hoofdstuk === ch)
    .sort((a, b) => String(a.datum || '').localeCompare(String(b.datum || '')));
  return `
    <div class="dm-akte-verslagen">
      <div class="dm-section-label" style="margin-top:2px">
        ${icon('scroll-text')} Sessieverslagen
        <button class="dm-btn dm-btn-sm dm-btn-primary" style="margin-left:auto"
          onclick="event.stopPropagation();window.dmPanel.verslagNieuw('${escArg(ch)}')"
          title="Nieuw sessieverslag voor deze akte">${icon('plus')} Verslag</button>
      </div>
      ${entries.length === 0
        ? '<p class="dm-hint" style="opacity:.7;margin:2px 0 0">Nog geen verslagen voor deze akte.</p>'
        : `<div class="dm-verslag-lijst">${entries.map(e => {
            const zichtbaar = !!e.visible;
            const aantalImg = (e.images || []).length;
            return `
              <div class="dm-verslag-rij${zichtbaar ? '' : ' is-verborgen'}">
                <span class="dm-verslag-titel" title="${esc(e.korteSamenvatting || '')}">${esc(e.korteSamenvatting || 'Naamloos verslag')}</span>
                ${e.datum ? `<span class="dm-hint">${esc(e.datum)}</span>` : ''}
                ${aantalImg ? `<span class="dm-hint">${icon('image')} ${aantalImg}</span>` : ''}
                <span class="dm-verslag-acties">
                  <button class="dm-btn dm-btn-sm dm-btn-icon" title="${zichtbaar ? 'Zichtbaar voor spelers — klik om te verbergen' : 'Verborgen — klik om te tonen'}"
                    onclick="event.stopPropagation();window.dmPanel.verslagVis('${escArg(e.id)}',${zichtbaar})">${zichtbaar ? icon('eye') : icon('lock')}</button>
                  <button class="dm-btn dm-btn-sm dm-btn-icon" title="Bewerken"
                    onclick="event.stopPropagation();window.dmPanel.verslagBewerk('${escArg(e.id)}')">${icon('pencil')}</button>
                  <button class="dm-btn dm-btn-sm dm-btn-icon dm-btn-danger-sm" title="Verwijderen"
                    onclick="event.stopPropagation();window.dmPanel.verslagVerwijder('${escArg(e.id)}')">${icon('trash')}</button>
                </span>
              </div>`;
          }).join('')}</div>`}
    </div>`;
}

function _akteNieuw() {
  const meta = window.app?.state?.meta || {};
  const hk = meta.hoofdstukken || {};
  const nums = Object.values(hk).map(v => v.num).filter(n => n < 90);
  const nextNum = nums.length ? Math.max(...nums) + 1 : 1;
  const nextKey = 'h' + nextNum;

  const body = `
    <form id="dm-akte-nieuw-form" class="dm-feature-section" style="margin:0">
      <div class="dm-feature-row" style="gap:8px">
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Nummer</label>
          <input id="dm-akte-n-num" class="dm-input dm-input-sm" type="number" min="1" value="${nextNum}">
        </div>
        <!-- De sleutel is een intern id; een DM hoeft er geen te verzinnen. -->
        <input id="dm-akte-n-key" type="hidden" value="${esc(nextKey)}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Titel</label>
        <input id="dm-akte-n-title" class="dm-input" placeholder="De nieuwe akte…" autofocus>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">In-game dag (optioneel)</label>
        <input id="dm-akte-n-dag" class="dm-input" placeholder="Dag van …">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Afbeeldingen (optioneel)</label>
        <label class="dm-btn dm-btn-sm dm-btn-ghost" style="cursor:pointer;display:inline-flex;align-items:center;gap:5px;width:max-content">
          ${icon('image')} Kies afbeeldingen
          <input id="dm-akte-n-imgs" type="file" accept="image/*" multiple hidden
            onchange="document.getElementById('dm-akte-n-imgs-hint').textContent = this.files.length ? this.files.length + ' gekozen — verborgen tot je ze tijdens spel onthult' : ''">
        </label>
        <span id="dm-akte-n-imgs-hint" class="dm-hint" style="font-size:11px"></span>
      </div>
      <div class="dm-feature-row" style="margin-top:6px">
        <button type="submit" class="dm-btn dm-btn-primary">${icon('save')} Aanmaken</button>
        <button type="button" class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
      </div>
    </form>`;
  window.app.openModal('Nieuwe akte', 'Voeg een akte toe aan de campagne', body);

  document.getElementById('dm-akte-nieuw-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const num = parseInt(document.getElementById('dm-akte-n-num')?.value) || nextNum;
    const key = (document.getElementById('dm-akte-n-key')?.value || '').trim() || ('h' + num);
    const title = (document.getElementById('dm-akte-n-title')?.value || '').trim() || ('Akte ' + num);
    const dag = (document.getElementById('dm-akte-n-dag')?.value || '').trim();
    // Bestanden nu al vastleggen — de modal (en dus het input-element) verdwijnt zo.
    const imgFiles = Array.from(document.getElementById('dm-akte-n-imgs')?.files || []);
    if ((window.app?.state?.meta?.hoofdstukken || {})[key]) {
      alert(`Sleutel "${key}" bestaat al — kies een andere.`);
      return;
    }
    const short = `A${num} · ${title.length > 22 ? title.slice(0, 22) + '…' : title}`;
    try {
      await api.saveHoofdstuk(key, { num, title, dag, short });
      const newMeta = await api.meta();
      if (window.app?.state) window.app.state.meta = newMeta;
      // Optionele afbeeldingen meteen aan de nieuwe akte hangen (verborgen sessielog-entry;
      // hergebruikt _scriptUploadImages — zie render-archief.js). Reveal/banner/logboek
      // werken daarna direct, net als bij uploaden vanuit de regie-picker.
      if (imgFiles.length) {
        try { await window._scriptUploadImages?.(key, imgFiles); }
        catch (e2) { console.warn('Akte-afbeeldingen uploaden mislukt', e2); }
      }
      _akteOpen.add(key);
      window.app.closeModal();
      _renderAktes();
    } catch (e) { alert('Aanmaken mislukt: ' + e.message); }
  });
};

// ── Akte-importer (Obsidian-hoofdstuk → regie-script) ──
let _akteImp = { plan: [], files: new Map(), chapterKey: '', reports: null, entityOptions: [] };

function _impNormJs(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}
function _impBaseJs(p) { return String(p || '').split(/[\\/]/).pop().trim(); }

function _akteImportWizard() {
  const hk = window.app?.state?.meta?.hoofdstukken || {};
  const aktes = Object.entries(hk).filter(([, v]) => (v.num ?? 99) < 90)
    .sort((a, b) => (a[1].num || 99) - (b[1].num || 99));
  if (!aktes.length) { alert('Maak eerst een akte aan met „Nieuwe akte".'); return; }
  _akteImp = { plan: [], files: new Map(), chapterKey: aktes[0][0], reports: null };

  const body = `
    <div class="dm-feature-section" style="margin:0">
      <p class="dm-hint" style="margin-top:0">Upload een hoofdstuk-<code>.md</code> uit Obsidian plus de bijbehorende afbeeldingen.
      De importer matcht <code>[[wikilinks]]</code> op bestaande kaarten, leest <code>![[afbeeldingen]]</code> en
      herkent monster-encounters. Je controleert alles vóór het wegschrijven.</p>
      <div class="dm-form-row">
        <label class="dm-form-label">Doel-akte</label>
        <select id="akte-imp-key" class="dm-input dm-input-sm" onchange="window.dmPanel.akteImpField('__key','key',this.value)">
          ${aktes.map(([k, v]) => `<option value="${esc(k)}">Akte ${esc(String(v.num ?? '?'))} — ${esc(v.title || k)}</option>`).join('')}
        </select>
      </div>
      <div class="dm-feature-row" style="gap:10px">
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Akte (.md)</label>
          <input id="akte-imp-md" class="dm-input dm-input-sm" type="file" accept=".md,text/markdown,text/plain">
        </div>
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Afbeeldingen (meerdere)</label>
          <input id="akte-imp-imgs" class="dm-input dm-input-sm" type="file" accept="image/*" multiple>
        </div>
      </div>
      <div class="dm-feature-row" style="margin-top:4px">
        <button class="dm-btn dm-btn-primary dm-btn-sm" onclick="window.dmPanel.akteImpAnalyse()">${icon('search')} Analyseer</button>
      </div>
      <div id="akte-imp-results" style="margin-top:10px"></div>
    </div>`;
  window.app.openModal('Importeer uit Obsidian', 'Akte → regie-script', body);
}

async function _akteImpAnalyse() {
  const keyEl = document.getElementById('akte-imp-key');
  _akteImp.chapterKey = keyEl ? keyEl.value : _akteImp.chapterKey;
  const mdEl = document.getElementById('akte-imp-md');
  const imgEl = document.getElementById('akte-imp-imgs');
  const out = document.getElementById('akte-imp-results');
  const mdFile = mdEl?.files?.[0];
  if (!mdFile) { if (out) out.innerHTML = '<p class="dm-hint" style="color:var(--gb-danger,#b44)">Kies eerst een .md-bestand.</p>'; return; }
  if (out) out.innerHTML = '<p class="dm-hint">Analyseren…</p>';

  _akteImp.files = new Map();
  const imageNames = [];
  for (const f of (imgEl?.files || [])) { _akteImp.files.set(_impNormJs(_impBaseJs(f.name)), f); imageNames.push(f.name); }

  let md = '';
  try { md = await mdFile.text(); } catch { if (out) out.innerHTML = '<p class="dm-hint">Kon het bestand niet lezen.</p>'; return; }

  _akteImp.md = md;      // bewaren, zodat de tekst straks mee de akte in gaat
  try {
    const r = await api.importAktePreview({ md, imageNames, chapterKey: _akteImp.chapterKey });
    _akteImp.plan = r.plan || [];
    _akteImp.reports = r.reports || {};
    _akteImp.entityOptions = r.entityOptions || [];
    _renderAkteImpPlan();
  } catch (e) {
    if (out) out.innerHTML = `<p class="dm-hint" style="color:var(--gb-danger,#b44)">Analyse mislukt: ${esc(e.message)}</p>`;
  }
}

function _renderAkteImpPlan() {
  const out = document.getElementById('akte-imp-results');
  if (!out) return;
  const plan = _akteImp.plan;
  const ENT_ICON = { personages: 'user', locaties: 'map-pin', organisaties: 'landmark', voorwerpen: 'package' };
  const nImg = plan.filter(s => s.type === 'image' && s.include).length;
  const nEnt = plan.filter(s => s.type === 'entity' && s.include).length;
  const nEnc = plan.filter(s => s.type === 'encounter' && s.include).length;
  const existing = (window.app?.state?.meta?.hoofdstukken?.[_akteImp.chapterKey]?.script || []).length;

  const rows = plan.map(s => {
    const off = s.include ? '' : ' style="opacity:.4"';
    const chk = `<input type="checkbox" ${s.include ? 'checked' : ''} onchange="window.dmPanel.akteImpToggle('${s.id}')">`;
    if (s.type === 'kop') {
      return `<div class="dm-imp-row"${off}>
        ${chk} ${icon('minus')}
        <input class="dm-input dm-input-sm" style="flex:1" value="${esc(s.titel || '')}"
          oninput="window.dmPanel.akteImpField('${s.id}','titel',this.value)" placeholder="Sectiekop">
        <span class="dm-imp-tag dm-imp-tag--ok">sectie</span></div>`;
    }
    if (s.type === 'image') {
      const miss = s._status === 'missing';
      return `<div class="dm-imp-row"${off}>
        ${chk} ${icon('image')}
        <input class="dm-input dm-input-sm" style="flex:1" value="${esc(s.caption || '')}"
          oninput="window.dmPanel.akteImpField('${s.id}','caption',this.value)" placeholder="Onderschrift">
        ${miss ? `<span class="dm-imp-tag dm-imp-tag--warn" title="Bestand niet meegeüpload">${esc(s.file)} — ontbreekt</span>`
               : `<span class="dm-imp-tag dm-imp-tag--ok">${esc(s.file)}</span>`}</div>`;
    }
    if (s.type === 'entity') {
      const um = s._status === 'unmatched';
      const sel = s.entityId ? `${s.entityType}::${s.entityId}` : '';
      return `<div class="dm-imp-row"${off}>
        ${chk} ${icon(ENT_ICON[s.entityType] || 'help-circle')}
        <span style="flex:0 1 auto;min-width:0;${um ? 'color:#f0cba8' : ''}" title="Naam in het hoofdstuk">${esc(s.name)}</span>
        ${um ? '<span class="dm-imp-tag dm-imp-tag--warn">geen match</span>'
             : `<span class="dm-imp-tag dm-imp-tag--ok">${esc(s.entityType)}</span>`}
        <select class="dm-input dm-input-sm" style="flex:1;min-width:120px" onchange="window.dmPanel.akteImpEntityPick('${s.id}',this.value)">
          <option value="">${um ? '— koppel aan kaart —' : '— wijzig kaart —'}</option>
          ${_akteImpEntityOptionsHtml(sel)}
        </select></div>`;
    }
    // encounter
    const mons = (s.monsters || []).map((m, mi) => `
      <div class="dm-imp-mon">
        <input class="dm-input dm-input-sm" style="width:42px" type="number" min="1" value="${m.count}"
          onchange="window.dmPanel.akteImpMonField('${s.id}',${mi},'count',this.value)">×
        <input class="dm-input dm-input-sm" style="flex:1" value="${esc(m.name)}"
          oninput="window.dmPanel.akteImpMonField('${s.id}',${mi},'name',this.value)">
        ${m.matched ? `<span class="dm-imp-tag dm-imp-tag--ok">statblock</span>`
                    : `<span class="dm-imp-tag dm-imp-tag--warn">geen statblock</span>`}
      </div>`).join('');
    return `<div class="dm-imp-row dm-imp-row--enc"${off}>
      <div style="display:flex;align-items:center;gap:6px">${chk} ${icon('crossed-swords')}
        <input class="dm-input dm-input-sm" style="flex:1" value="${esc(s.name)}"
          oninput="window.dmPanel.akteImpField('${s.id}','name',this.value)" placeholder="Encounter-naam"></div>
      <div class="dm-imp-mons">${mons || '<span class="dm-hint">geen monsters herkend</span>'}</div></div>`;
  }).join('');

  out.innerHTML = `
    <div class="dm-imp-summary">${nImg} afbeelding(en) · ${nEnt} kaart(en) · ${nEnc} encounter(s)</div>
    <div class="dm-imp-list">${rows || '<p class="dm-hint">Niets herkend in dit bestand.</p>'}</div>
    <div class="dm-feature-row" style="margin-top:8px;gap:14px;align-items:center">
      <label class="dm-imp-mode"><input type="radio" name="akte-imp-mode" value="replace" checked> Vervang script${existing ? ` (${existing} stappen worden vervangen)` : ''}</label>
      <label class="dm-imp-mode"><input type="radio" name="akte-imp-mode" value="append"> Voeg toe aan bestaand</label>
    </div>
    <div class="dm-feature-row" style="margin-top:8px">
      <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.akteImpApply()">${icon('save')} Importeer in akte</button>
      <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
    </div>`;
}

function _akteImpToggle(id) {
  const s = _akteImp.plan.find(x => x.id === id);
  if (s) { s.include = !s.include; _renderAkteImpPlan(); }
}
function _akteImpField(id, f, val) {
  if (id === '__key' && f === 'key') { _akteImp.chapterKey = val; return; }
  const s = _akteImp.plan.find(x => x.id === id);
  if (s) s[f] = val;
}
const _ENT_TYPE_LABEL = { personages: 'Personages', locaties: 'Locaties', organisaties: 'Organisaties', voorwerpen: 'Voorwerpen' };
function _akteImpEntityOptionsHtml(selected) {
  const byType = {};
  for (const o of (_akteImp.entityOptions || [])) (byType[o.type] = byType[o.type] || []).push(o);
  return Object.keys(byType).map(t => `<optgroup label="${esc(_ENT_TYPE_LABEL[t] || t)}">${
    byType[t].map(o => { const v = `${o.type}::${o.id}`; return `<option value="${esc(v)}"${v === selected ? ' selected' : ''}>${esc(o.name)}</option>`; }).join('')
  }</optgroup>`).join('');
}
function _akteImpEntityPick(id, val) {
  const s = _akteImp.plan.find(x => x.id === id);
  if (!s) return;
  if (!val) { return; } // niets gekozen — laat huidige staat staan
  const [type, eid] = val.split('::');
  const opt = (_akteImp.entityOptions || []).find(o => o.type === type && o.id === eid);
  if (!opt) return;
  s.entityType = type; s.entityId = eid; s.name = opt.name; s._status = 'manual'; s.include = true;
  _renderAkteImpPlan();
}
function _akteImpMonField(id, mi, f, val) {
  const s = _akteImp.plan.find(x => x.id === id);
  if (s && s.monsters && s.monsters[mi]) s.monsters[mi][f] = f === 'count' ? (parseInt(val) || 1) : val;
}

async function _akteImpApply() {
  const modeEl = document.querySelector('input[name="akte-imp-mode"]:checked');
  const mode = modeEl ? modeEl.value : 'replace';
  const out = document.getElementById('akte-imp-results');
  const fd = new FormData();
  fd.append('plan', JSON.stringify(_akteImp.plan));
  fd.append('chapterKey', _akteImp.chapterKey);
  fd.append('mode', mode);
  // De markdown zelf gaat mee. De importer las hem, haalde de tokens eruit en
  // gooide hem weg — daarom stond Obsidian tijdens het spelen nog open. Nu is
  // de tekst van de akte meteen gevuld en kun je hem in de lade spelen.
  if (_akteImp.md) fd.append('md', _akteImp.md);
  // Alleen bestanden voor opgenomen, aanwezige image-stappen meesturen.
  const sent = new Set();
  for (const s of _akteImp.plan) {
    if (s.type !== 'image' || !s.include) continue;
    const key = _impNormJs(_impBaseJs(s.file));
    if (sent.has(key)) continue;
    const f = _akteImp.files.get(key);
    if (f) { fd.append('images', f, f.name); sent.add(key); }
  }
  try {
    const r = await api.importAkteApply(fd);
    const newMeta = await api.meta();
    if (window.app?.state) window.app.state.meta = newMeta;
    if (out) out.innerHTML = `<div class="dm-imp-summary" style="color:var(--gb-ok,#3a7)">
      ✓ Geïmporteerd in ${esc(r.chapterKey)} — ${r.stepsAdded} stappen toegevoegd
      (${r.imagesUploaded} afbeeldingen, ${r.encountersCreated} encounters). Script telt nu ${r.scriptLength} stappen.</div>
      <div class="dm-feature-row" style="margin-top:8px"><button class="dm-btn dm-btn-primary" onclick="window.app.closeModal()">${icon('check')} Klaar</button></div>`;
    _renderAktes();
  } catch (e) {
    if (out) out.innerHTML = `<p class="dm-hint" style="color:var(--gb-danger,#b44)">Import mislukt: ${esc(e.message)}</p>`;
  }
}


// ── Diensten toegang per groep ──
// Dezelfde volgorde en dezelfde soortnamen als de tabbalk: dit is dezelfde
// reeks diensten, alleen van de andere kant bekeken.
const _DIENSTEN_TOEGANG_INFO = [
  { key: 'herberg',   label: 'Herberg',      icon: 'beer'      },
  { key: 'tempel',    label: 'Tempels',      icon: 'church'    },
  { key: 'facties',   get label() { return window._factiesLabel(); },  icon: 'landmark'  },
  { key: 'tweespalt', label: 'Gokhuis',      icon: 'dice'      },
  { key: 'gock',      label: 'Detective',    icon: 'search'    },
  { key: 'ursula',    label: 'Waarzegger',   icon: 'sparkles'  },
  { key: 'magizoo',   label: 'Magizoöloog',  icon: 'paw-print' },
  { key: 'woekeraar', label: 'Geldschieter',    icon: 'coins'     },
];

const _STAAT_LABELS = {
  verborgen:    { label: 'Verborgen',    icoon: () => icon('eye-off'),   cls: 'staat-verborgen'    },
  zichtbaar:    { label: 'Zichtbaar',    icoon: () => icon('eye'),       cls: 'staat-zichtbaar'    },
  beschikbaar:  { label: 'Beschikbaar',  icoon: () => icon('lock-open'), cls: 'staat-beschikbaar'  },
};
const _STAAT_CYCLE = ['verborgen', 'zichtbaar', 'beschikbaar'];

async function _renderDienstenToegang() {
  const el = _tabEl('toegang');
  if (!el) return;
  el.innerHTML = _dmLoading('Laden…');

  let data;
  try { data = await api.getDienstenToegang(); }
  catch { el.innerHTML = '<div class="dm-feature-section"><p class="dm-form-label" style="opacity:.6">Kon toegangsdata niet laden.</p></div>'; return; }

  const { alle = {}, groups = [] } = data;

  // Bouw de tabel op
  const colHeaders = groups.map(g =>
    `<th style="min-width:90px;text-align:center;font-size:.8rem;padding:4px 6px;word-break:break-word">${esc(g.name)}${g.active ? ' <span style="opacity:.5">(actief)</span>' : ''}</th>`
  ).join('');

  const rows = _DIENSTEN_TOEGANG_INFO.map(d => {
    const cols = groups.map(g => {
      const staat = (alle[g.id] || {})[d.key] || 'beschikbaar';
      const s = _STAAT_LABELS[staat];
      return `<td data-party="${esc(g.name)}" style="text-align:center;padding:3px">
        <button class="dm-btn dm-btn-ghost toegang-toggle ${s.cls}"
          style="min-width:100px;font-size:.78rem;padding:3px 7px"
          onclick="window._toggleDienstToegang('${escArg(g.id)}','${escArg(d.key)}','${staat}')"
          title="Klik om te wisselen">
          ${s.icoon()} ${s.label}
        </button></td>`;
    }).join('');
    // De naam staat hier als invulveld en niet als tekst: dit is het enige
    // scherm waar alle diensten onder elkaar staan, dus het is de plek waar je
    // ze in één keer naar je eigen wereld omdoopt. Hetzelfde veld als op het
    // tabblad van die dienst zelf — dezelfde route, dezelfde bron.
    const naam = window._dienstNaam?.(d.key) || d.label;
    return `<tr>
      <td style="padding:4px 8px 4px 0;font-size:.85rem">
        <span class="dm-toegang-dienst">
          ${icon(d.icon, d.key === 'tweespalt' ? {cls:'icon-gi'} : {})}
          <input class="dm-input dm-input-sm dm-toegang-naam" maxlength="40"
            value="${esc(naam)}" placeholder="${esc(d.label)}"
            title="Hoe deze dienst in jouw campagne heet"
            onchange="window._dienstHernoem('${escArg(d.key)}', this.value)">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" style="padding:2px 7px"
            onclick="window._dienstUitnodigingEditor('${escArg(d.key)}','${escArg(d.label)}')"
            title="Uitnodigingsbrief schrijven en/of versturen naar de actieve groep">${icon('mail')}</button>
        </span>
      </td>
      ${cols}
    </tr>`;
  }).join('');

  el.innerHTML = `
    <div class="dm-feature-section">
      <div style="display:flex;align-items:center;gap:6px"><div class="dm-section-label">Toegang per groep</div>${helpBtn('dm_toegang')}</div>
      <div style="overflow-x:auto">
        <table class="dm-toegang-tabel" style="border-collapse:collapse;width:100%">
          <thead><tr>
            <th style="text-align:left;padding:4px 8px 4px 0;font-size:.8rem">Dienst</th>
            ${colHeaders}
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
`;
};

// Eén dienst hernoemen vanaf de toegangstabel. Facties is de uitzondering die
// hij altijd is: dat is een lijst facties en geen dienst-object, dus zijn naam
// woont in meta.factiesLabel en gaat langs zijn eigen route.
window._dienstHernoem = async (key, waarde) => {
  const naam = String(waarde || '').trim().slice(0, 40);
  if (key === 'facties') return _factiesLabelSave(naam);
  try {
    await api.put(`/meta/${key}`, { naam });
    const meta = window.app?.state?.meta;
    if (meta) { if (!meta[key]) meta[key] = {}; meta[key].naam = naam; }
    window._zetDienstLabels?.();
    _buildTabs?.();
    window._showToast?.(naam ? `Heet nu "${naam}"` : 'Terug naar de standaardnaam');
  } catch (e) { alert('Hernoemen mislukt: ' + e.message); }
};

window._toggleDienstToegang = async (groepId, dienst, huidig) => {
  const idx = _STAAT_CYCLE.indexOf(huidig);
  const nieuw = _STAAT_CYCLE[(idx + 1) % _STAAT_CYCLE.length];
  try {
    await api.setDienstToegang(groepId, dienst, nieuw);
    _renderDienstenToegang();
  } catch (err) { alert('Opslaan mislukt: ' + err.message); }
};

// Editor: schrijf/bewerk de uitnodigingsbrief van een dienst en bewaar of verstuur.
window._dienstUitnodigingEditor = async (dienst, label) => {
  let data = { uitnodiging: '', uitnodigingTitel: '', naam: label };
  try { data = await api.getDienstUitnodiging(dienst); } catch {}
  const naam = data.naam || label;
  window.app.openModal(`Uitnodiging — ${label}`, 'Schrijf de verzegelde uitnodiging; bewaar of verstuur naar de actieve groep', `
    <div class="dienst-uitnod-editor" data-naam="${esc(naam)}">
      <label class="dm-form-label">Titel</label>
      <input id="du-titel" class="dm-input" style="width:100%;margin-bottom:8px" placeholder="Een uitnodiging" value="${esc(data.uitnodigingTitel || '')}">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
        <label class="dm-form-label" style="margin:0">Brieftekst</label>
        <button class="dm-btn dm-btn-ghost dm-btn-sm" style="margin-left:auto" onclick="window._duSjabloon('${escArg(naam)}')" title="Standaard-sjabloon invullen">${icon('refresh-cw')} Sjabloon</button>
      </div>
      <p class="dm-hint" style="margin:0 0 4px">Opmaak met **vet**, *cursief*, {goud:kleur} kan. Leeg = standaard sjabloon.</p>
      <textarea id="du-tekst" class="dm-input" style="width:100%;min-height:150px;resize:vertical" placeholder="Schrijf hier de uitnodiging, of klik op Sjabloon…">${esc(data.uitnodiging || '')}</textarea>
      <div class="dm-form-row" style="margin-top:10px;justify-content:flex-end;gap:8px">
        <button class="dm-btn dm-btn-ghost" onclick="window._duOpslaan('${escArg(dienst)}',false)">${icon('save')} Opslaan</button>
        <button class="dm-btn dm-btn-primary" onclick="window._duOpslaan('${escArg(dienst)}',true,'${escArg(label)}')">${icon('mail')} Opslaan &amp; versturen</button>
      </div>
    </div>`);
};
window._duSjabloon = (naam) => {
  const ta = document.getElementById('du-tekst');
  if (ta) ta.value = `Geachte avonturier,\n\nUw daden in ${window._campagneNaam?.() || 'deze streek'} zijn ons niet ontgaan. **${naam}** opent haar deuren voor u en nodigt u uit om langs te komen. Wij menen dat u hier welkom zult zijn.\n\nMet achting,\n${naam}`;
};
window._duOpslaan = async (dienst, verstuur, label) => {
  const uitnodiging      = document.getElementById('du-tekst')?.value || '';
  const uitnodigingTitel = document.getElementById('du-titel')?.value || '';
  try {
    await api.saveDienstUitnodiging(dienst, { uitnodiging, uitnodigingTitel });
    if (verstuur) {
      const res = await api.dienstUitnodiging(dienst);
      window.app.closeModal();
      _showToast(`${icon('mail')} Uitnodiging voor ${label} bezorgd bij ${res.bezorgd} speler${res.bezorgd === 1 ? '' : 's'}.`);
      _renderDienstenToegang();
    } else {
      _showToast(`${icon('save')} Uitnodigingstekst opgeslagen.`);
    }
  } catch (e) { alert('Mislukt: ' + e.message); }
};

// Regie-balk: snelkeuze om tijdens het spelen een factie- of dienstbrief te sturen.
async function _openRegieBriefPicker() {
  let facties = [];
  try { facties = (await api.getFacties()).facties || []; } catch {}
  const factieBtns = facties.length
    ? facties.map(f => `<button class="dm-btn dm-btn-ghost dm-rb-brief-item" onclick="window._regieBriefVerstuur('factie','${escArg(f.id)}','${escArg(f.naam)}')">${icon(f.embleem || 'landmark')} ${esc(f.naam)}</button>`).join('')
    : '<p class="dm-hint" style="opacity:.7">Nog geen facties ingesteld.</p>';
  const dienstBtns = _DIENSTEN_TOEGANG_INFO.map(d =>
    `<button class="dm-btn dm-btn-ghost dm-rb-brief-item" onclick="window._regieBriefVerstuur('dienst','${escArg(d.key)}','${escArg(d.label)}')">${icon(d.icon)} ${esc(d.label)}</button>`).join('');
  window.app.openModal('Verzegelde uitnodiging sturen', 'Onthult het doel voor de actieve groep én bezorgt elke speler een cinematische brief', `
    <div class="dm-rb-brief-picker">
      <div class="dm-section-label">${icon('landmark')} Facties<span class="dm-sectie-hulp">${helpBtn('dm_toegang_facties')}</span></div>
      <div class="dm-rb-brief-grid">${factieBtns}</div>
      <div class="dm-section-label" style="margin-top:14px">${icon('church')} Diensten<span class="dm-sectie-hulp">${helpBtn('dm_toegang_diensten')}</span></div>
      <div class="dm-rb-brief-grid">${dienstBtns}</div>
    </div>`);
}
window._regieBriefVerstuur = async (soort, id, naam) => {
  try {
    const res = soort === 'factie' ? await api.factieUitnodiging(id) : await api.dienstUitnodiging(id);
    window.app.closeModal();
    _showToast(`${icon('mail')} Verzegelde uitnodiging voor ${esc(naam)} bezorgd bij ${res.bezorgd} speler${res.bezorgd === 1 ? '' : 's'}.`);
  } catch (e) { alert('Versturen mislukt: ' + e.message); }
};

async function _loadSpells() {
  const url = _isHpCampaign()
    ? '/api/bron/hp-spells'
    : 'https://www.dnd5eapi.co/api/spells';
  try {
    const r = await fetch(url);
    const d = await r.json();
    _spellList = d.results || [];
  } catch {
    _spellList = [];
  }
  if (_activeTab === 'spreuken') _renderSpreuken();
};

function _renderSpreuken() {
  const el = document.querySelector('.dm-tab-content[data-tab="spreuken"]');
  if (!el) return;
  if (_spellDetail) { el.innerHTML = _spellDetailHtml(_spellDetail); return; }
  if (_spellList === null) _loadSpells();

  // Only rebuild the DOM when the search input doesn't exist yet
  if (!document.getElementById('dm-spell-search')) {
    el.innerHTML = `
      ${_dmTabHead({ icon: 'open-book', title: 'Spreuken', actions: helpBtn('dm_spreuken') })}
      <div class="dm-feature-section">
        <div class="dm-feature-row">
          <input class="dm-input" id="dm-spell-search" placeholder="Zoek spreuk…"
            oninput="window.dmPanel.spellSearch(this.value)">
        </div>
        <p id="dm-spell-loading" class="dm-hint"></p>
      </div>
      <p id="dm-spell-noresults" class="dm-hint" style="padding:0 12px;display:none">Geen resultaten gevonden.</p>
      <div id="dm-spell-results"></div>`;
    setTimeout(() => {
      const inp = document.getElementById('dm-spell-search');
      if (inp) { inp.value = _spellQuery; inp.focus(); }
    }, 0);
  }
  _updateSpellResults();
};

function _updateSpellResults() {
  const loading   = document.getElementById('dm-spell-loading');
  const noresults = document.getElementById('dm-spell-noresults');
  const results   = document.getElementById('dm-spell-results');
  if (!results) return;

  if (loading) loading.textContent = _spellList === null ? 'Spreukenlijst laden…' : '';

  const q = _spellQuery.toLowerCase().trim();
  const filtered = q && _spellList
    ? _spellList.filter(s => s.name.toLowerCase().includes(q)).slice(0, 5)
    : [];

  if (noresults) noresults.style.display = (q && filtered.length === 0 && _spellList !== null) ? 'block' : 'none';
  results.innerHTML = filtered.map(s =>
    `<div class="dm-spell-row" onclick="window.dmPanel.spellOpen('${escArg(s.index)}')">${esc(s.name)}</div>`
  ).join('');
};

function _spellDetailHtml(s) {
  // De acht PHB-scholen blijven Engels (Evocation, niet "Oproeping") — net als
  // overal in de app. Alleen de scholen van een Wands & Wizards-campagne, die
  // geen PHB-term zijn, krijgen een Nederlandse naam.
  const schoolMap = {
    Charm: 'Bezwering', Curse: 'Vloek', Transfiguration: 'Gedaanteverandering',
    Healing: 'Genezing',
  };
  const levelStr = s.level === 0 ? 'Cantrip' : `Level ${s.level}`;
  const school   = schoolMap[s.school?.name] || s.school?.name || '';
  const comps    = [
    s.components?.includes('V') ? 'V' : '',
    s.components?.includes('S') ? 'G' : '',
    s.components?.includes('M') ? `M (${s.material || '…'})` : '',
  ].filter(Boolean).join(', ');
  const _md = t => t
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
  const desc   = (s.desc || []).map(p => `<p class="dm-spell-p">${_md(esc(p))}</p>`).join('');
  const higher = s.higher_level?.length
    ? `<p class="dm-spell-p dm-spell-higher"><strong>Op hogere niveaus:</strong> ${esc(s.higher_level.join(' '))}</p>`
    : '';

  let link = '';
  if (_isHpCampaign()) {
    const wikiSlug = s.name.replace(/\s*\/.*$/, '').trim().replace(/\s+/g, '_');
    link = `<a class="dm-spell-link" href="https://harrypotter.fandom.com/wiki/${encodeURIComponent(wikiSlug)}" target="_blank" rel="noopener">HP-wiki →</a>`;
  } else {
    const wikidotSlug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    link = `<a class="dm-spell-link" href="https://dnd5e.wikidot.com/spell:${wikidotSlug}" target="_blank" rel="noopener">Wikidot →</a>`;
  }

  return `
    <div class="dm-feature-section dm-spell-detail">
      <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.spellBack()" title="Terug naar overzicht" style="margin-bottom:10px">←</button>
      <div class="dm-spell-name">${esc(s.name)}</div>
      <div class="dm-spell-meta">${levelStr} · ${school}${s.ritual ? ' · Ritueel' : ''}</div>
      <div class="dm-spell-props">
        <div><span>Casting Time</span><span>${esc(s.casting_time)}</span></div>
        <div><span>Range</span><span>${esc(s.range)}</span></div>
        ${comps ? `<div><span>Components</span><span>${esc(comps)}</span></div>` : ''}
        <div><span>Duration</span><span>${esc(s.duration)}${s.concentration ? ' (concentration)' : ''}</span></div>
      </div>
      <div class="dm-spell-desc">${desc}${higher}</div>
      ${link}
      <div style="margin-top:14px;border-top:1px solid rgba(255,255,255,0.10);padding-top:12px">
        <div style="font-size:10px;color:rgba(255,255,255,0.40);letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px">Afbeelding voor spelers</div>
        <img id="dm-spell-img-thumb" src="/api/files/spell-img-${esc(s.index)}?t=${Date.now()}"
          style="max-width:100%;max-height:110px;border-radius:6px;display:block;margin-bottom:8px"
          onerror="this.style.display='none'" alt="">
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" style="gap:5px"
          onclick="window.dmPanel.pickSpellImage('${escArg(s.index)}','${escArg(s.name || '')}')">
          ${icon('image')} Afbeelding kiezen of uploaden
        </button>
      </div>
    </div>`;
};

async function _spellOpen(index) {
  const el = document.querySelector('.dm-tab-content[data-tab="spreuken"]');
  if (el) el.innerHTML = _dmLoading();
  try {
    if (_isHpCampaign()) {
      // HP spreuken zijn volledig in de lijst opgeslagen — geen tweede fetch nodig
      if (!_spellList) await _loadSpells();
      _spellDetail = (_spellList || []).find(s => s.index === index) || null;
      if (!_spellDetail) throw new Error('not found');
    } else {
      const r  = await fetch(`https://www.dnd5eapi.co/api/spells/${index}`);
      _spellDetail = await r.json();
    }
    _renderSpreuken();
  } catch {
    if (el) el.innerHTML = '<p class="dm-hint" style="padding:12px">Laden mislukt.</p>';
  }
};

function _spellBack() {
  _spellDetail = null;
  _renderSpreuken();
};

function _spellSearch(q) {
  _spellQuery = q;
  _updateSpellResults();
};

async function _importObsidian(files) {
  const resultsEl = document.getElementById('import-md-results');
  if (!files?.length || !resultsEl) return;
  resultsEl.classList.remove('hidden');
  resultsEl.innerHTML = '<div class="import-md-row import-md-loading">⏳ Bezig met importeren…</div>';

  const formData = new FormData();
  for (const f of files) formData.append('files', f);

  try {
    const res = await fetch('/api/import/obsidian', {
      method: 'POST', credentials: 'include', body: formData,
    });
    const { results } = await res.json();
    const TYPE_LABELS = {
      personages: 'Personage', locaties: 'Locatie', organisaties: 'Organisatie',
      voorwerpen: 'Voorwerp', document: 'Document',
    };
    resultsEl.innerHTML = results.map(r => r.ok
      ? `<div class="import-md-row import-md-ok">✓ <strong>${r.name}</strong> <span class="import-md-type">${TYPE_LABELS[r.type] || r.type}</span></div>`
      : `<div class="import-md-row import-md-err">✕ ${r.error}</div>`
    ).join('');
    // Reset file input
    const inp = document.getElementById('import-md-input');
    if (inp) inp.value = '';
    // Reload entities in background so new items show up
    if (results.some(r => r.ok)) {
      setTimeout(() => window.app?.refreshSection?.('archief'), 400);
    }
  } catch (err) {
    resultsEl.innerHTML = `<div class="import-md-row import-md-err">✕ Fout: ${err.message}</div>`;
  }
};



// ── Reveal strip ──

function _positionRevealStrip() {
  const el = document.getElementById('dm-reveal-strip');
  if (!el) return;
  const main = document.querySelector('main') || document.querySelector('#app > .flex-1');
  if (main) {
    const top = Math.round(main.getBoundingClientRect().top);
    el.style.top = top + 'px';
  }
};

function _renderRevealStrip() {
  const el = document.getElementById('dm-reveal-strip');
  if (!el) return;
  // Niet opnieuw renderen als de strip al geminimaliseerd is
  if (el.classList.contains('dm-reveal-strip--minimized')) return;
  _positionRevealStrip();
  el.classList.toggle('dm-reveal-strip--visible', true);
  const thumbs = _revealQueue.slice(0, 5);
  const more   = Math.max(0, _revealQueue.length - 5);
  el.innerHTML = `
    <div style="padding-bottom:6px;border-bottom:1px solid rgba(196,168,122,0.3);margin-bottom:2px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
        <div class="dm-form-label" style="margin:0">Afbeeldingen</div>
        <div style="display:flex;gap:4px">
          <button onclick="window.dmPanel.toggleRevealStrip()" title="Minimaliseren"
            style="background:none;border:none;cursor:pointer;font-size:12px;color:var(--color-ink-dim);padding:0 2px;line-height:1;">−</button>
          <button onclick="window.dmPanel.closeRevealStrip()" title="Sluiten"
            style="background:none;border:none;cursor:pointer;font-size:12px;color:var(--color-ink-dim);padding:0 2px;line-height:1;">${icon('x')}</button>
        </div>
      </div>
      <select class="dm-select" style="width:100%;font-size:10px;"
        onchange="window.dmPanel.setRevealChapter(this.value)">
        <option value="">— Akte —</option>
        ${_hkOptions(_revealChapter)}
      </select>
    </div>
    ${_revealLoading
      ? `<div class="dm-reveal-empty">⏳</div>`
      : !_revealChapter
        ? `<div class="dm-reveal-empty">Selecteer een akte om afbeeldingen te onthullen.</div>`
        : thumbs.length === 0
          ? `<div class="dm-reveal-empty">Geen verborgen afbeeldingen.<br><span style="opacity:.6">Verberg ze eerst in het logboek.</span></div>`
          : thumbs.map(item => `
              <div class="dm-reveal-thumb" id="dm-thumb-${esc(item.imgId)}">
                <img class="dm-reveal-thumb-img" src="${esc(item.url)}" loading="lazy"
                  onclick="window.dmPanel.revealImage('${escArg(item.sessieId)}','${escArg(item.imgId)}')"
                  title="${esc(item.caption) || 'Klik om te onthullen'}">
                <div class="dm-reveal-thumb-foot">
                  <span class="dm-reveal-thumb-caption">${esc(item.caption) || '—'}</span>
                  <button class="dm-btn dm-btn-sm" style="font-size:9px;padding:1px 6px;"
                    onclick="window.dmPanel.revealImage('${escArg(item.sessieId)}','${escArg(item.imgId)}')">▶</button>
                </div>
              </div>`).join('')
          + (more > 0 ? `<div style="font-size:9px;color:var(--color-ink-dim);text-align:center;padding:4px 0">+${more} meer verborgen</div>` : '')
    }`;
};

async function _loadRevealQueue(chapterKey) {
  _revealQueue = [];
  if (!chapterKey) { _renderRevealStrip(); return; }
  _revealLoading = true;
  _renderRevealStrip();
  try {
    const archief = await api.listArchief();
    for (const entry of (archief.sessieLog || [])) {
      if (entry.hoofdstuk !== chapterKey) continue;
      for (const img of (entry.images || [])) {
        const obj = typeof img === 'string' ? { id: img, visible: true } : img;
        if (obj.visible === false) {
          _revealQueue.push({
            sessieId: entry.id,
            imgId:    obj.id,
            caption:  obj.caption || '',
            url:      api.fileUrl(obj.id),
          });
        }
      }
    }
  } finally {
    _revealLoading = false;
    _renderRevealStrip();
  }
};

// `caption` is het onderschrift van de regie-stap. De server stuurt bij een
// reveal img.caption van de sessieLog-entry mee, niet die van het script — dus
// nemen we 'm hier meteen mee. Zo herstelt een afbeelding zichzelf zodra je 'm
// toont, ook als de twee ooit uit elkaar zijn gelopen.
async function _revealImage(sessieId, imgId, caption) {
  // Animate the thumbnail out
  const thumb = document.getElementById(`dm-thumb-${imgId}`);
  if (thumb) {
    thumb.classList.add('revealing');
    await new Promise(r => setTimeout(r, 250));
  }
  // Remove from queue (strip is no longer shown)
  _revealQueue = _revealQueue.filter(i => i.imgId !== imgId);
  // Onthullen gaat per groep: de server zet groups[gid].imageVis en stuurt het
  // groupId mee in het socket-event, zodat een reveal voor deze groep niet bij
  // een andere groep op tafel belandt. Het onderschrift van de regie-stap gaat
  // mee, zodat script en sessieLog niet uit elkaar lopen.
  try {
    await api.onthulAfbeelding(sessieId, imgId, caption || '', window._activeGroupId || null);
  } catch (err) {
    console.error('Reveal failed', err);
  }
};

// ── Regie-balk ──

async function _loadRegieBalk(chapterKey, chapterTitle) {
  _rbChapter   = chapterKey;
  _rbTitle     = chapterTitle || chapterKey;
  _rbRevealed  = new Set();
  _rbGroep     = window._activeGroupId || null;
  // Eerder gedane stappen terughalen. Zonder dit begon de balk weer op 0/x
  // terwijl de spelers hun onthullingen gewoon hielden — je moest dan uit je
  // hoofd weten waar je gebleven was.
  api.getAkteVoortgang(chapterKey, _rbGroep)
    .then(v => {
      if (_rbChapter !== chapterKey) return;      // ondertussen andere akte geopend
      (v?.stappen || []).forEach(id => _rbRevealed.add(id));
      _renderRegieBalk();
      if (v?.pauze) _toonHervatScherm(chapterKey, v.pauze);
    })
    .catch(() => {});
  _rbFilter    = 'all';
  _rbMinimized = false;
  _rbScript    = [];  // leeg tot data geladen is
  _renderRegieBalk();
  // Ambiance-scènes voor de snelknop in de balk laden, dan opnieuw renderen.
  _refreshAmbCache().then(() => _renderRegieBalk());
  // Wat staat er nog open in deze akte? Eén regel in de balk, geen venster dat
  // het spel ophoudt: je ziet het op het moment dat je hem opent, en je klikt
  // erop als je er iets mee wilt.
  _rbNakijken = 0;
  api.akteNamen(chapterKey)
    .then(r => {
      if (_rbChapter !== chapterKey) return;
      const namen = r?.namen || [];
      const tekst = window.app?.state?.meta?.hoofdstukken?.[chapterKey]?.tekst || '';
      const beelden = new Set((tekst.match(/!\[\[([^\]]+)\]\]/g) || [])
        .map(v => v.slice(3, -2)).filter(v => /\.[a-z0-9]{2,4}$/i.test(v)));
      _rbNakijken = namen.filter(n => !n.kaartje).length + namen.filter(n => n.concept).length + beelden.size;
      _renderRegieBalk();
    })
    .catch(() => {});

  try {
    // Haal verse meta én archief parallel op
    const [freshMeta, archief, encounters] = await Promise.all([
      api.meta(),
      api.listArchief().catch(() => ({ sessieLog: [] })),
      api.listEncounters().catch(() => []),
    ]);
    if (window.app?.state) window.app.state.meta = freshMeta;
    _rbScript = freshMeta?.hoofdstukken?.[chapterKey]?.script || [];
    // Sfeer van deze akte meteen naar het tafelscherm sturen.
    const akteSfeer = freshMeta?.hoofdstukken?.[chapterKey]?.sfeer;
    if (akteSfeer) api.setAkteSfeer(chapterKey, akteSfeer).catch(() => {});

    // Voeg alle sessie-afbeeldingen van deze akte toe die nog niet in het script staan
    const addedFileIds = new Set(_rbScript.filter(x => x.type === 'image').map(x => x.fileId));
    for (const entry of (archief.sessieLog || [])) {
      if (entry.hoofdstuk !== chapterKey) continue;
      for (const img of (entry.images || [])) {
        const id = typeof img === 'string' ? img : img.id;
        if (!addedFileIds.has(id)) {
          _rbScript.push({
            id:       'auto-' + id,
            type:     'image',
            fileId:   id,
            sessieId: entry.id,
            caption:  typeof img === 'object' ? (img.caption || '') : '',
          });
          addedFileIds.add(id);
        }
      }
    }

    // Idem voor encounters: die krijgen bij het aanmaken al een akteId mee, dus
    // ze hier nóg eens handmatig aan het script toevoegen was dubbel werk. De
    // afbeeldingen hierboven werden al zo aangevuld; encounters bleven achter.
    const addedEncIds = new Set(_rbScript.filter(x => x.type === 'encounter').map(x => x.encounterId));
    for (const enc of (encounters || [])) {
      if (enc.akteId !== chapterKey || addedEncIds.has(enc.id)) continue;
      _rbScript.push({
        id:          'auto-' + enc.id,
        type:        'encounter',
        encounterId: enc.id,
        name:        enc.name || 'Encounter',
      });
      addedEncIds.add(enc.id);
    }
    _encounters = encounters || _encounters;   // meteen bruikbaar voor de titel
  } catch {
    // Fallback naar gecachte meta
    _rbScript = window.app?.state?.meta?.hoofdstukken?.[chapterKey]?.script || [];
  }
  // Markeer welke entity-items een geheim hebben → bepaalt de 'Geheim'-knop.
  _rbSecretIds = new Set();
  _rbBriefIds  = new Set();
  _rbCodeIds   = new Set();
  _rbEntityImg = {};
  try {
    const entTypes = [...new Set(_rbScript.filter(x => x.type === 'entity' && x.entityType).map(x => x.entityType))];
    const lists = await Promise.all(entTypes.map(t => api.listEntities(t).catch(() => [])));
    for (const list of lists) {
      for (const e of (list || [])) {
        if ((e.data?.geheim || '').trim()) _rbSecretIds.add(e.id);
        if ((e.data?.tekst || '').trim()) _rbBriefIds.add(e.id);
        if (e.data?.gecodeerd && (e.data?.tekst || '').trim()) _rbCodeIds.add(e.id);
        // Portret onthouden: de strip toonde alleen een generiek icoon, waardoor
        // je als DM moest gokken welk kaartje welke entiteit was.
        if (e.data?.imageId) _rbEntityImg[e.id] = e.data.imageId;
      }
    }
  } catch { /* ok */ }
  _renderRegieBalk();
};

function _renderRegieBalkItem(item) {
  // Een sectiekop onthult niets; hij deelt de strook op zodat je ziet waar je
  // bent. Klikken springt naar dezelfde sectie in het verhaalpaneel.
  if (item.type === 'kop') {
    return `<div class="dm-rb-kop" data-kop="${esc(item.id)}" data-titel="${esc(item.titel || '')}"
      onclick="window.dmPanel.ladeNaarSectie('${escArg(item.titel || '')}')"
      title="Ga naar deze sectie in het verhaal">
      <span class="dm-rb-kop-lijn"></span>
      <span class="dm-rb-kop-titel">${esc(item.titel || 'Sectie')}</span>
    </div>`;
  }
  const revealed = _rbRevealed.has(item.id);
  const typeIcon  = item.type === 'image'
    ? icon('image')
    : item.type === 'entity'
      ? icon('eye')
      : item.type === 'dungeon'
        ? icon('castle')
        : item.type === 'rust'
          ? icon(item.restType === 'long' ? 'moon' : 'zap')
          : item.type === 'brief'
            ? icon('mail')
            : item.type === 'loot'
              ? icon('coins')
              : item.type === 'muziek'
                ? icon('music')
                : icon('crossed-swords', { cls: 'icon-gi' });
  const rustLabel = item.type === 'rust'
    ? `${item.restType === 'long' ? 'Long' : 'Short'} Rest — ${item.locatie === 'herberg' ? 'Herberg' : 'Veld'}`
    : '';
  const briefLabel = item.type === 'brief'
    ? `Brief${item.titel ? `: ${item.titel}` : ''} — ${item.ontvangerType === 'groep' ? 'Party' : (item.spelerNaam || 'Speler')}`
    : '';
  const name      = item.type === 'image' ? (item.caption || 'Afbeelding')
    : item.type === 'rust'  ? rustLabel
    : item.type === 'brief' ? briefLabel
    : item.type === 'muziek' ? `${item.name || 'Muziek'}${item.herhaal ? ' ⟳' : ''}`
    : (item.name || '—');

  const ENTITY_ICONS = {
    personages:    icon('user'),
    locaties:      icon('map-pin'),
    organisaties:  icon('landmark'),
    voorwerpen:    icon('package'),
  };

  let thumbHtml;
  if (item.type === 'image') {
    // Placeholder-icoon eronder; de afbeelding dekt het af. Ontbreekt/laadt-niet de
    // afbeelding (bv. geluid-stap), dan blijft het icoon staan i.p.v. een broken-image-?.
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-image">${icon('image')}${item.fileId ? `<img class="dm-rb-item-img" src="${esc(api.fileUrl(item.fileId))}" loading="lazy" draggable="false" onerror="this.remove()">` : ''}</div>`;
  } else if (item.type === 'dungeon') {
    const dIcon = item.roomId ? icon('map-pin') : icon('castle');
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-dungeon">${dIcon}</div>`;
  } else if (item.type === 'rust') {
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-rust">${icon(item.restType === 'long' ? 'moon' : 'zap')}</div>`;
  } else if (item.type === 'brief') {
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-brief">${icon('mail')}</div>`;
  } else if (item.type === 'loot') {
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-loot">${icon('vault')}</div>`;
  } else if (item.type === 'muziek') {
    thumbHtml = `<div class="dm-rb-item-entity-thumb dm-rb-entity-muziek">${icon('music')}</div>`;
  } else {
    const entityIcon = item.type === 'entity'
      ? (ENTITY_ICONS[item.entityType] || icon('eye'))
      : icon('crossed-swords', { cls: 'icon-gi' });
    const cls  = item.type === 'entity' ? `dm-rb-entity-${esc(item.entityType)}` : 'dm-rb-entity-encounter';
    // Icoon blijft als onderlaag staan: laadt de thumbnail niet, dan zie je dat
    // i.p.v. een kapot-afbeeldingsteken.
    const imgId = item.type === 'entity' ? _rbEntityImg[item.entityId] : null;
    thumbHtml = `<div class="dm-rb-item-entity-thumb ${cls}${imgId ? ' dm-rb-entity-image' : ''}">${entityIcon}` +
      (imgId ? `<img class="dm-rb-item-img" src="${esc(api.thumbUrl(imgId))}" loading="lazy" draggable="false" onerror="this.remove()">` : '') +
      `</div>`;
  }

  // Onthul-acties. Entiteiten krijgen meerdere modi (volledig/vaag/geheim) en
  // blijven bedienbaar na een reveal zodat de DM kan opschalen (vaag → volledig
  // → geheim). Overige items (afbeelding/encounter/dungeon) houden één reveal.
  const isEntity   = item.type === 'entity';
  const canVague   = isEntity && ['personages', 'locaties', 'documenten'].includes(item.entityType);
  const hasSecret  = isEntity && _rbSecretIds.has(item.entityId);
  // Een document met tekst kan op het tafelscherm; is hij gecodeerd, dan kan
  // hij daarna ontcijferd worden. Allebei horen ze hier thuis: het zijn
  // momenten in de akte, net als een geheim onthullen.
  const isBrief    = isEntity && item.entityType === 'documenten' && _rbBriefIds.has(item.entityId);
  const isCode     = isBrief && _rbCodeIds.has(item.entityId);
  let actions;
  if (item.type === 'rust') {
    // Rust-stap: party-brede rust starten (met de locatie van de stap). Blijft klikbaar
    // (opnieuw triggeren mag); de check-overlay markeert dat 'm gedraaid is.
    actions = `<button class="dm-rb-reveal-btn" onclick="window.dmPanel.regieBalkRust('${escArg(item.id)}')" title="${item.restType === 'long' ? 'Long' : 'Short'} Rest starten (${item.locatie === 'herberg' ? 'herberg' : 'veld'})">${icon('play')}</button>`;
  } else if (item.type === 'loot') {
    // Vondst-stap: bouwt de verdeling en opent het lootvenster. Blijft klikbaar —
    // een kamer kan twee keer bezocht worden.
    actions = `<button class="dm-rb-reveal-btn" onclick="window.dmPanel.regieBalkLoot('${escArg(item.id)}')" title="Vondst onthullen">${icon('vault')}</button>`;
  } else if (item.type === 'muziek') {
    // Muziek-stap: druk op play bij Spotify. Blijft klikbaar — dezelfde sfeer kan
    // later in de akte terugkomen, en na een pauze wil je 'm opnieuw starten.
    actions = `<button class="dm-rb-reveal-btn" onclick="window.dmPanel.regieBalkMuziek('${escArg(item.id)}')" title="Muziek starten${item.herhaal ? ' (blijft herhalen)' : ''}">${icon('play')}</button>`;
  } else if (item.type === 'brief') {
    // Brief-stap: verstuur naar de gekozen ontvanger(s) + grote reveal op de tablet.
    // Blijft klikbaar (opnieuw sturen mag); de check-overlay markeert dat 'm verstuurd is.
    actions = `<button class="dm-rb-reveal-btn" onclick="window.dmPanel.regieBalkStuurBrief('${escArg(item.id)}')" title="Brief versturen (${item.ontvangerType === 'groep' ? 'party' : 'speler'})">${icon('mail')}</button>`;
  } else if (isEntity) {
    actions = `
      ${canVague ? `<button class="dm-rb-reveal-btn dm-rb-reveal-btn--vaag" onclick="window.dmPanel.regieBalkRevealVague('${escArg(item.id)}')" title="Vaag onthullen">${icon('eye-off')}</button>` : ''}
      <button class="dm-rb-reveal-btn dm-rb-reveal-btn--vol" onclick="window.dmPanel.regieBalkReveal('${escArg(item.id)}')" title="Volledig onthullen">${icon('eye')}</button>
      ${hasSecret ? `<button class="dm-rb-reveal-btn dm-rb-reveal-btn--geheim" onclick="window.dmPanel.regieBalkRevealSecret('${escArg(item.id)}')" title="Geheim onthullen">${icon('lock')}</button>` : ''}
      ${isBrief ? `<button class="dm-rb-reveal-btn dm-rb-reveal-btn--tafel" onclick="window.dmPanel.regieBalkNaarTafel('${escArg(item.id)}')" title="Op het tafelscherm leggen">${icon('monitor')}</button>` : ''}
      ${isCode ? `<button class="dm-rb-reveal-btn dm-rb-reveal-btn--ontcijfer" onclick="window.dmPanel.regieBalkOntcijfer('${escArg(item.id)}')" title="Ontcijferen — de letters vliegen naar hun plek">${icon('lock-open')}</button>` : ''}`;
  } else {
    actions = !revealed
      ? `<button class="dm-rb-reveal-btn" onclick="window.dmPanel.regieBalkReveal('${escArg(item.id)}')" title="Onthul">${icon('play')}</button>`
      : '';
  }

  // Knoppen liggen over het beeldvlak (onder elkaar, zoals de archiefkaartjes);
  // de voet is daardoor volledig voor de naam. Voorheen verdrongen drie knoppen
  // de tekst tot een paar letters en werd het gokken welk kaartje wat was.
  return `<div class="dm-rb-item${revealed ? ' dm-rb-item--revealed' : ''}" data-rb-id="${esc(item.id)}">
    <div class="dm-rb-item-thumb-wrap">
      ${thumbHtml}
      ${revealed ? `<div class="dm-rb-item-revealed-overlay">${icon('check')}</div>` : ''}
      ${actions ? `<span class="dm-rb-item-actions">${actions}</span>` : ''}
    </div>
    <div class="dm-rb-item-foot">
      <span class="dm-rb-item-icon">${typeIcon}</span>
      <span class="dm-rb-item-name" title="${esc(name)}">${esc(name)}</span>
    </div>
  </div>`;
};

// Hoe hoog de regie-balk is, weet alleen de balk. De schermen erboven houden die ruimte vrij.
let _rbMeter = null;
function _regieBalkMeten(el) {
  if (_rbMeter || !window.ResizeObserver) return;
  _rbMeter = new ResizeObserver(() => {
    const h = el.offsetHeight || 0;
    document.body.style.setProperty('--rb-hoogte', `${h}px`);
    document.body.classList.toggle('regie-aan', h > 0);
  });
  _rbMeter.observe(el);
}

function _renderRegieBalk() {
  const el = document.getElementById('dm-regie-balk');
  if (!el) return;
  _regieBalkMeten(el);

  if (!_rbChapter) {
    el.classList.remove('dm-regie-balk--visible');
    return;
  }

  el.classList.add('dm-regie-balk--visible');

  if (_rbMinimized) {
    el.innerHTML = `<div class="dm-regie-balk-minimized-bar">
      <button class="dm-regie-balk-expand-btn" onclick="window.dmPanel.regieBalkToggleMinimize()">
        ${icon('clipboard-list')} ${esc(_rbTitle)} <span style="opacity:.5">▲</span>
      </button>
    </div>`;
    return;
  }

  const FILTER_TABS = [
    { key: 'all',       label: 'Alle' },
    { key: 'image',     label: icon('image') },
    { key: 'entity',    label: icon('eye') },
    { key: 'encounter', label: icon('swords') },
    { key: 'dungeon',   label: icon('castle') },
  ];

  const items = _rbFilter === 'all'
    ? _rbScript
    : _rbScript.filter(x => x.type === _rbFilter);

  const revealedCount = _rbRevealed.size;
  const totalCount    = _rbScript.length;

  // Een innerHTML-rebuild zet scrollLeft terug op 0, waardoor de balk bij elke
  // onthulling zichtbaar terugsprong naar het begin. Positie bewaren en herstellen.
  const prevScroll = document.getElementById('dm-rb-scroll')?.scrollLeft || 0;

  el.innerHTML = `
    <div class="dm-regie-balk-inner">
      <div class="dm-regie-balk-header">
        <div class="dm-regie-balk-header-left">
          <span class="dm-regie-balk-akte-label">${icon('clipboard-list')} ${esc(_rbTitle)}</span>
          ${_rbNakijken ? `<button class="dm-rb-nakijken" onclick="window._akteNakijken('${escArg(_rbChapter)}')"
            title="Wat er nog te doen is in deze akte">${icon('clipboard-list')} ${_rbNakijken} na te kijken</button>` : ''}
          ${totalCount > 0 ? `<button class="dm-rb-progress dm-rb-progress--btn" onclick="window.dmPanel.regieBalkRevealNext()" title="Volgende onthullen" ${revealedCount >= totalCount ? 'disabled' : ''}>${revealedCount}/${totalCount} ${icon('chevron-right')}</button>` : ''}
          <div class="dm-regie-balk-filters">
            ${FILTER_TABS.map(t => `
              <button class="dm-regie-balk-filter${_rbFilter === t.key ? ' active' : ''}"
                onclick="window.dmPanel.regieBalkFilter('${t.key}')">${t.label}</button>`).join('')}
          </div>
        </div>
        <div class="dm-regie-balk-header-right">
          <div class="dm-rb-amb">${
            _ambCache.actief
              ? `<button class="dm-regie-balk-btn dm-rb-amb-btn--on" onclick="window._ambStop()"
                   title="Stop ambiance: ${esc(_ambCache.scenes.find(s => s.id === _ambCache.actief)?.label || '')}">${icon('volume-2')}</button>`
              : (_ambCache.scenes.length
                ? `<select class="dm-rb-amb-select" title="Ambiance afspelen bij iedereen"
                     onchange="if(this.value)window._ambPlay(this.value)">
                     <option value="">${icon ? '' : ''}♪ Ambiance…</option>
                     ${_ambCache.scenes.map(s => `<option value="${esc(s.id)}">${esc(s.label || 'Scène')}</option>`).join('')}
                   </select>`
                : '')
          }</div>
          <button class="dm-regie-balk-btn dm-rb-combat-btn${_combat?.active ? '' : ' hidden'}" id="dm-rb-combat-btn"
            onclick="window.dmPanel.combatExpand()" title="Gevecht uitklappen">${icon('stiletto',{cls:'icon-gi'})}</button>
          <span class="dm-rb-sep"></span>
          <div class="dm-rb-rust">
            <button class="dm-regie-balk-btn" onclick="window.dmPanel.rustMenu(event)" title="Rust starten">${icon('moon')} <span class="dm-rb-btn-label">Rust</span></button>
          </div>
          <!-- Een level-up hoort bij een moment aan tafel, en dat moment zit
               hier — niet in een instellingenpaneel. Gunnen, niet uitvoeren:
               de spelers kiezen zelf hun HP. -->
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.regieBalkLevelUp(this)"
            title="Zet voor iedereen die meedoet een level-up klaar">${icon('sparkles')} <span class="dm-rb-btn-label">Level</span></button>
          ${window.app?.state?.meta?.levelup?.systeem === 'xp' ? `
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.regieBalkXp(this)"
            title="XP uitdelen aan wie vanavond meedoet">${icon('star')} <span class="dm-rb-btn-label">XP</span></button>` : ''}
          <button class="dm-regie-balk-btn" onclick="window.stemronde?.dm()"
            title="Het mooiste moment van de avond — iedereen stemt, de winnaar krijgt Heroic Inspiration">${icon('vote')} <span class="dm-rb-btn-label">Stemmen</span></button>
          <span class="dm-rb-sep"></span>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.regieBalkBrief()" title="Stuur een verzegelde uitnodiging (factie of dienst)">${icon('mail')} <span class="dm-rb-btn-label">Uitnodiging</span></button>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.terugblikMenu(event)" title="Wat voorafging — een terugblik op de vorige sessie, op het tafelscherm">${icon('hourglass')} <span class="dm-rb-btn-label">Terugblik</span></button>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.sfeerMenu(event)" title="Sfeer van het tafelscherm kiezen">${icon('sparkles')} <span class="dm-rb-btn-label">Sfeer</span></button>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.tabletNaarSfeer(this)" title="Tablet → sfeerscherm (leeg het gepresenteerde beeld)">${icon('monitor')}</button>
          <span class="dm-rb-sep"></span>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.ladeToggle()" title="De tekst van deze akte, met de knoppen erin">${icon('book-open')} <span class="dm-rb-btn-label">Verhaal</span></button>
          <button class="dm-regie-balk-btn" onclick="window.dmPanel.sheetsPrint()" title="Character sheets van de party — printbaar blad per speler">${icon('scroll-text')}</button>
          <button class="dm-regie-balk-btn dm-rb-pauze-btn" onclick="window.dmPanel.regieBalkPauze()" title="Akte pauzeren — legt HP en voortgang vast om later te hervatten">${icon('pause')}</button>
          <div class="dm-rb-venster">
            <button class="dm-regie-balk-btn dm-rb-venster-btn" onclick="window.dmPanel.regieBalkToggleMinimize()" title="Balk minimaliseren">−</button>
            <button class="dm-regie-balk-btn dm-rb-venster-btn" onclick="window.dmPanel.regieBalkClose()" title="Balk sluiten (de akte blijft actief)">${icon('x')}</button>
          </div>
        </div>
      </div>
      ${document.getElementById('regie-lade') ? '' : `<div class="dm-regie-balk-scroll-wrap">
        <button class="dm-rb-scroll-btn dm-rb-scroll-btn--left" onclick="window._rbScroll(-1)" title="Naar links">&#8249;</button>
        <div class="dm-regie-balk-scroll" id="dm-rb-scroll">
          ${items.length === 0
            ? `<div class="dm-regie-balk-empty">${_rbScript.length === 0
                ? (window.app?.state?.meta?.hoofdstukken?.[_rbChapter]?.tekst
                    ? 'Deze akte heeft een tekst — open hem met <b>Verhaal</b>; de knoppen staan daar in de tekst zelf.'
                    : 'Geen script-items voor deze akte. Schrijf de akte (ganzenveer in de Aktes-tab) of voeg items toe via het logboek.')
                : 'Geen items in dit filter.'}</div>`
            : items.map(item => _renderRegieBalkItem(item)).join('')}
        </div>
        <button class="dm-rb-scroll-btn dm-rb-scroll-btn--right" onclick="window._rbScroll(1)" title="Naar rechts">&#8250;</button>
      </div>`}
    </div>`;
  // De balk is nu smaller of breder geworden (zijn stappenstrook valt weg zodra
  // de lade openstaat); de lade meet hem opnieuw, anders overlapt hij.
  if (document.getElementById('regie-lade')) _ladeMeetBalk();
  if (prevScroll) {
    const scrollEl = document.getElementById('dm-rb-scroll');
    if (scrollEl) scrollEl.scrollLeft = prevScroll;
  }
  // Verberg geminimaliseerde combat-balk als aktebar open is
  document.body.classList.add('dm-rb-active');
  requestAnimationFrame(_rbInitDrag);
};

// ── De lade ─────────────────────────────────────────────────────────────────
// Tijdens het spelen stond op de laptop Obsidian op de helft van het scherm.
// Die plek neemt de lade in: hij schuift omhoog uit de regie-balk en toont de
// **tekst van de akte zelf**, met de knoppen erin. Geen tweede lijst naast het
// script — de tekst ís het script (zie docs/voorstel-akteregie.md).
//
// Bewust onderin en niet ernaast: een zijpaneel duwt de app in zijn smalle
// indeling, en je kijkt tijdens het spelen afwisselend naar de tekst en naar de
// kaartjes erboven — niet naar allebei tegelijk.
let _rbNakijken  = 0;       // hoeveel er in deze akte nog na te kijken valt
let _ladeSecties = [];      // [{titel, tekst}]
let _ladeIdx     = 0;
let _ladeTekst   = '';
let _ladeStand   = 'half';  // 'dicht' | 'half' | 'hoog' — de lade is een lade
let _ladeZoek    = '';

const _kopNorm = (v) => String(v || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

// Splits op koppen; wat vóór de eerste kop staat is de inleiding. Tot zes
// niveaus diep, want juist de diepe koppen dragen in een hoofdstuk de scènes.
function _splitsSecties(tekst) {
  const regels = String(tekst || '').split('\n');
  const uit = [];
  let huidig = { titel: '', niveau: 0, regels: [] };
  for (const r of regels) {
    const m = r.match(/^\s*(#{1,6})\s+(.+?)\s*$/);
    if (m) {
      if (huidig.titel || huidig.regels.join('').trim()) uit.push(huidig);
      huidig = { titel: m[2], niveau: m[1].length, regels: [] };
    } else huidig.regels.push(r);
  }
  if (huidig.titel || huidig.regels.join('').trim()) uit.push(huidig);
  return uit.map(s => ({ titel: s.titel, niveau: s.niveau, tekst: s.regels.join('\n').trim() }));
}

function _ladeOpen() { return !!document.getElementById('regie-lade'); }

// Waar je gebleven was, per akte. Een sessie eindigt zelden op een sectiegrens;
// volgende week open je de akte en sta je waar je stopte.
const _ladePlekSleutel = () => `akteLade:${_rbChapter || ''}`;
function _ladePlekLees() {
  try { return parseInt(localStorage.getItem(_ladePlekSleutel()) || '0', 10) || 0; } catch { return 0; }
}
function _ladePlekSchrijf(i) {
  try { localStorage.setItem(_ladePlekSleutel(), String(i)); } catch { /* privémodus */ }
}

// De bladwijzer staat bij de akte (niet in localStorage): zichtbaar in de
// strook, en hij reist mee naar een ander apparaat.
let _ladeBladwijzer = null;   // { titel, op } van de lopende akte
// Vergelijken op titel als die er is, anders op positie: de eerste sectie van
// een akte heeft vaak geen kop ("Inleiding" is ons label, niet de tekst), en
// juist daar kun je net zo goed blijven steken.
function _ladeBwGelijk(titel, i) {
  const bw = _ladeBladwijzer;
  if (!bw) return false;
  if (bw.titel) return _kopNorm(titel) === _kopNorm(bw.titel);
  return Number.isInteger(bw.index) && bw.index === i;
}
function _ladeBladwijzerIdx() {
  if (!_ladeBladwijzer) return -1;
  const i = _ladeSecties.findIndex((x, n) => _ladeBwGelijk(x.titel, n));
  return i;
}
async function _ladeBladwijzerZet(titel, index, wis) {
  if (!_rbChapter) return;
  try {
    const r = await api.put(`/meta/akte/${encodeURIComponent(_rbChapter)}/bladwijzer`,
      wis ? { wis: true } : { titel: titel || '', index });
    _ladeBladwijzer = r?.bladwijzer || null;
  } catch (e) { _showToast('Bladwijzer opslaan mislukt: ' + e.message); return; }
  if (_ladeOpen()) _ladeRender();
}
// Vanuit de pauzeknop: leg vast waar je stopte, zonder dat de DM eraan denkt.
async function _ladeBladwijzerBijPauze() {
  const sec = _ladeSecties[_ladeIdx];
  if (!_rbChapter || !sec) return;
  try { await api.put(`/meta/akte/${encodeURIComponent(_rbChapter)}/bladwijzer`, { titel: sec.titel || '', index: _ladeIdx }); }
  catch { /* een mislukte bladwijzer mag het pauzeren niet ophouden */ }
}

async function _ladeToggle() {
  if (_ladeOpen()) return _ladeSluit();
  if (!_rbChapter) return;
  // De tekst komt van de DM-route: `GET /meta` stuurt hem niet meer mee.
  try {
    const regie = await api.akteRegie(_rbChapter);
    _ladeTekst = regie?.tekst || '';
    _ladeBladwijzer = regie?.bladwijzer || null;
  } catch {
    _ladeTekst = window.app?.state?.meta?.hoofdstukken?.[_rbChapter]?.tekst || '';
  }
  _ladeSecties = _splitsSecties(_ladeTekst);
  // Een bladwijzer wint van de stille localStorage-plek: die heb je zelf gezet
  // (of hij is bij het pauzeren gezet), dus dáár wil je beginnen.
  const _bwIdx = _ladeBladwijzerIdx();
  _ladeIdx = _bwIdx >= 0 ? _bwIdx : Math.min(_ladePlekLees(), Math.max(0, _ladeSecties.length - 1));
  // De akte-module levert de renderer én de knoppen; die moet weten welke akte
  // er speelt, anders belandt een getoond beeld in de sessielog van niemand.
  const mod = await import('./akte-schrijven.js?v=55');
  mod.zetAkte(_rbChapter, _ladeTekst);
  window._akteRegieRender = mod.regieNaarHtml;
  let lade = document.getElementById('regie-lade');
  if (!lade) {
    lade = document.createElement('div');
    lade.id = 'regie-lade';
    lade.className = 'regie-lade';
    document.body.appendChild(lade);
  }
  document.body.classList.add('lade-open');
  // De balk geeft zijn stappenstrook op zodra de lade openstaat: die stappen
  // staan dan in de tekst, en samen namen ze ruim de helft van het scherm.
  _renderRegieBalk();
  _ladeRender();
}

// De akte-module roept dit aan als er in de lade iets aan een blok is
// veranderd: verse tekst ophalen en opnieuw tekenen, op dezelfde sectie.
window._ladeHerlaad = async () => {
  if (!document.getElementById('regie-lade') || !_rbChapter) return;
  try {
    const regie = await api.akteRegie(_rbChapter);
    _ladeTekst = regie?.tekst || '';
    _ladeSecties = _splitsSecties(_ladeTekst);
    _ladeIdx = Math.min(_ladeIdx, Math.max(0, _ladeSecties.length - 1));
    const mod = await import('./akte-schrijven.js?v=55');
    mod.zetAkte(_rbChapter, _ladeTekst);
    _ladeRender();
  } catch { /* de lade blijft staan zoals hij stond */ }
};

function _ladeSluit() {
  document.body.classList.remove('lade-open', 'lade-hoog', 'lade-dicht');
  document.getElementById('regie-lade')?.remove();
  _renderRegieBalk();   // de stappenstrook komt terug
}

// De lade staat op de regie-balk, en die is nu eens één regel en dan weer twee
// (geminimaliseerd, filters, een lange strook). Dus meten in plaats van gokken.
function _ladeMeetBalk() {
  const h = document.getElementById('dm-regie-balk')?.offsetHeight || 0;
  document.body.style.setProperty('--rb-hoogte', `${h}px`);
}

function _ladeRender() {
  const lade = document.getElementById('regie-lade');
  if (!lade) return;
  _ladeMeetBalk();
  document.body.classList.toggle('lade-hoog', _ladeStand === 'hoog');
  document.body.classList.toggle('lade-dicht', _ladeStand === 'dicht');
  const heeftTekst = _ladeSecties.length > 0;
  const s = _ladeSecties[_ladeIdx];
  const treffers = _ladeZoek
    ? _ladeSecties.map((sec, i) => ({ i, sec })).filter(({ sec }) =>
        `${sec.titel} ${sec.tekst}`.toLowerCase().includes(_ladeZoek.toLowerCase()))
    : [];
  lade.innerHTML = `
    <div class="regie-lade-kop">
      <button class="regie-lade-greep" onclick="window.dmPanel.ladeHoogte()"
        title="${_ladeStand === 'hoog' ? 'Half scherm' : _ladeStand === 'half' ? 'Heel scherm' : 'Uitklappen'}">${
          icon(_ladeStand === 'hoog' ? 'minus' : _ladeStand === 'half' ? 'maximize-2' : 'chevron-right')}</button>
      <span class="regie-lade-titel">${icon('book-open')} ${esc(_rbTitle || 'Verhaal')}</span>
      ${heeftTekst ? `
        <div class="regie-lade-nav">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_ladeIdx <= 0 ? 'disabled' : ''}
            onclick="window.dmPanel.ladeStap(-1)" title="Vorige sectie">${icon('chevron-left')}</button>
          <span class="regie-lade-teller">${_ladeIdx + 1} / ${_ladeSecties.length}</span>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_ladeIdx >= _ladeSecties.length - 1 ? 'disabled' : ''}
            onclick="window.dmPanel.ladeStap(1)" title="Volgende sectie">${icon('chevron-right')}</button>
        </div>` : ''}
      <div class="regie-lade-zoek">
        ${icon('search', { cls: 'regie-lade-zoek-icoon' })}
        <input class="dm-input dm-input-sm" id="regie-lade-zoek" placeholder="Zoek in deze akte…"
          value="${esc(_ladeZoek)}" oninput="window.dmPanel.ladeZoek(this.value)">
      </div>
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.ladeSchrijf()"
        title="Deze akte bewerken">${icon('feather')}</button>
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.ladeToggle()" title="Lade sluiten">${icon('x')}</button>
    </div>
    ${heeftTekst ? `
      <nav class="regie-lade-secties">
        ${_ladeSecties.map((sec, i) => `
          <span class="regie-lade-sectie-wrap">
            <button class="regie-lade-sectie regie-lade-sectie--n${sec.niveau || 2}${i === _ladeIdx ? ' is-actief' : ''}${_ladeBwGelijk(sec.titel, i) ? ' is-bladwijzer' : ''}"
              onclick="window.dmPanel.ladeGaNaar(${i})">${esc(sec.titel || 'Inleiding')}</button>
            <button class="regie-lade-bw${_ladeBwGelijk(sec.titel, i) ? ' is-aan' : ''}"
              title="${_ladeBwGelijk(sec.titel, i) ? 'Bladwijzer weghalen' : 'Hier ben ik gebleven'}"
              onclick="window.dmPanel.ladeBladwijzer(${i})">${icon('pin')}</button>
          </span>`).join('')}
      </nav>` : ''}
    <div class="regie-lade-body" id="regie-lade-body">
      ${!heeftTekst
        ? `<p class="dm-hint">Deze akte heeft nog geen tekst. Schrijf hem met de ganzenveer hierboven, of lees een .md in.</p>`
        : _ladeZoek
          ? (treffers.length
              ? treffers.map(({ i, sec }) => `
                  <button class="regie-lade-treffer" onclick="window.dmPanel.ladeGaNaar(${i})">
                    ${icon('chevron-right')} ${esc(sec.titel || 'Inleiding')}
                    <span class="regie-lade-treffer-stuk">${esc(_ladeFragment(sec.tekst, _ladeZoek))}</span>
                  </button>`).join('')
              : `<p class="dm-hint">Niets gevonden voor “${esc(_ladeZoek)}”.</p>`)
          : `${s.titel ? `<h2 class="akte-kop akte-kop--n${s.niveau || 2}">${esc(s.titel)}</h2>` : ''}
             ${window._akteRegieRender ? window._akteRegieRender(s.tekst, { acties: true }) : ''}`}
    </div>`;
  document.getElementById('regie-lade-body')?.scrollTo({ top: 0 });
}

// Een stukje tekst rond de treffer, zodat je ziet wélke plek je kiest.
function _ladeFragment(tekst, zoek) {
  const i = tekst.toLowerCase().indexOf(zoek.toLowerCase());
  if (i < 0) return '';
  return (i > 30 ? '… ' : '') + tekst.slice(Math.max(0, i - 30), i + 70).replace(/\s+/g, ' ') + '…';
}

function _ladeGaNaar(i) {
  if (i < 0 || i >= _ladeSecties.length) return;
  _ladeIdx = i;
  _ladeZoek = '';
  _ladePlekSchrijf(i);
  _ladeRender();
}

// Vanuit de balk: open de lade en spring naar die sectie.
function _ladeNaarSectie(titel) {
  const ga = () => {
    const i = _ladeSecties.findIndex(x => _kopNorm(x.titel) === _kopNorm(titel));
    if (i >= 0) _ladeGaNaar(i);
  };
  if (!_ladeOpen()) _ladeToggle().then(ga); else ga();
}

// Voortgang wegschrijven. Gebundeld met een korte vertraging: tijdens het
// spelen klik je soms een reeks onthullingen achter elkaar, en dat hoeft geen
// reeks requests te worden.
function _rbBewaarVoortgang() {
  if (!_rbChapter) return;
  clearTimeout(_rbVoortgangT);
  const akte  = _rbChapter;
  const groep = _rbGroep;
  _rbVoortgangT = setTimeout(() => {
    api.saveAkteVoortgang(akte, [..._rbRevealed], groep).catch(() => {});
  }, 600);
}

// Werk één regie-stap bij zonder de hele balk te herbouwen. Scheelt de zichtbare
// flits bij elke onthulling (en houdt de scrollpositie sowieso intact). Staat het
// item niet in de DOM — bv. weggefilterd of balk geminimaliseerd — dan valt het
// terug op een volledige render.
function _rbUpdateItem(itemId) {
  _rbBewaarVoortgang();
  const item = _rbScript.find(x => x.id === itemId);
  const row  = document.querySelector(`#dm-rb-scroll .dm-rb-item[data-rb-id="${window.CSS?.escape ? CSS.escape(itemId) : itemId}"]`);
  if (!item || !row) { _renderRegieBalk(); return; }
  row.outerHTML = _renderRegieBalkItem(item);
  // Teller in de kop meelaten lopen met de nieuwe stand.
  const prog = document.querySelector('.dm-rb-progress');
  if (prog) {
    prog.innerHTML = `${_rbRevealed.size}/${_rbScript.length} ${icon('chevron-right')}`;
    prog.disabled  = _rbRevealed.size >= _rbScript.length;
  }
}

// Scroll de regie-balk met de pijlknoppen
window._rbScroll = (dir) => {
  const el = document.getElementById('dm-rb-scroll');
  if (el) el.scrollBy({ left: dir * 320, behavior: 'smooth' });
};

// Initialiseer drag-to-scroll op de regie-balk scrollrij
function _rbInitDrag() {
  const el = document.getElementById('dm-rb-scroll');
  if (!el || el._dragInit) return;
  el._dragInit = true;
  let isDown = false, startX = 0, scrollLeft = 0;
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    isDown = true;
    startX = e.pageX - el.offsetLeft;
    scrollLeft = el.scrollLeft;
    el.classList.add('dm-rb-scroll--dragging');
  });
  el.addEventListener('mouseleave', () => { isDown = false; el.classList.remove('dm-rb-scroll--dragging'); });
  el.addEventListener('mouseup',    () => { isDown = false; el.classList.remove('dm-rb-scroll--dragging'); });
  el.addEventListener('mousemove', e => {
    if (!isDown) return;
    e.preventDefault();
    const x    = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.5;
    el.scrollLeft = scrollLeft - walk;
  });
};

// De catalogus van tafelscherm-effecten, één keer opgehaald. En welke toestand
// er nu op het scherm staat: dat weet de server niet — hij stuurt het effect
// door en vergeet het, want een tablet die opnieuw opstart hoort een schoon
// scherm te tonen, niet de mist van drie uur geleden.
let _fxCatalogus = null;
let _fxToestand  = null;

async function _fxCatalogusLaden() {
  if (!_fxCatalogus) _fxCatalogus = (await api.displayFxLijst()).fx || [];
  return _fxCatalogus;
}

// Sfeermenu voor het tafelscherm. De keuze wordt bij de akte bewaard, dus
// volgende sessie staat hij er weer. De effecten eronder zijn eenmalig en
// worden nergens opgeslagen — die vuur je af op een dramatisch moment.
function _sfeerMenu(ev) {
  document.getElementById('dm-sfeer-menu')?.remove();
  const knop = ev?.currentTarget;
  if (!knop) return;
  const sferen  = window._SFEREN || [];
  const huidig  = window.app?.state?.meta?.hoofdstukken?.[_rbChapter]?.sfeer || 'haard';
  const menu = document.createElement('div');
  menu.id = 'dm-sfeer-menu';
  menu.className = 'dm-rust-menu dm-sfeer-menu';
  menu.innerHTML = `
    <div class="dm-rust-menu-kop">Sfeer van het tafelscherm</div>
    <div class="dm-sfeer-grid">
      ${sferen.map(s => `
        <button class="dm-sfeer-knop${s.id === huidig ? ' is-actief' : ''}" data-sfeer="${esc(s.id)}">${esc(s.label)}</button>`).join('')}
    </div>
    <div class="dm-rust-menu-kop">Effect<span class="dm-sectie-hulp">${helpBtn('dm_tafelscherm_fx')}</span></div>
    <div class="dm-sfeer-fx" id="dm-sfeer-fx">
      <p class="dm-hint" style="opacity:.6;margin:0">Laden…</p>
    </div>`;
  document.body.appendChild(menu);
  const r = knop.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(r.left - 60, window.innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.bottom = `${window.innerHeight - r.top + 6}px`;

  menu.querySelectorAll('.dm-sfeer-knop').forEach(b => b.addEventListener('click', async () => {
    menu.querySelectorAll('.dm-sfeer-knop').forEach(x => x.classList.toggle('is-actief', x === b));
    if (!_rbChapter) return;
    try {
      await api.setAkteSfeer(_rbChapter, b.dataset.sfeer);
      const hs = window.app?.state?.meta?.hoofdstukken?.[_rbChapter];
      if (hs) hs.sfeer = b.dataset.sfeer;      // lokaal bijwerken, scheelt een refetch
    } catch { _showToast('Kon de sfeer niet opslaan'); }
  }));
  // De knoppen komen uit de catalogus op de server (`lib/display-fx.js`), zodat
  // een nieuw effect niet op drie plekken bijgeschreven hoeft te worden. Eén
  // keer ophalen per sessie; daarna staat hij in `_fxCatalogus`.
  _fxCatalogusLaden().then(lijst => {
    const bak = document.getElementById('dm-sfeer-fx');
    if (!bak) return;
    const knop = (f) => `<button class="dm-rust-loc-btn dm-fx-knop${_fxToestand === f.id ? ' is-actief' : ''}"
      data-fx="${esc(f.id)}" title="${f.soort === 'toestand' ? 'Blijft staan tot je hem uitzet' : 'Eenmalig'}">${icon(f.icoon)} ${esc(f.label)}</button>`;
    const flitsen   = lijst.filter(f => f.soort === 'flits');
    const toestanden = lijst.filter(f => f.soort === 'toestand');
    bak.innerHTML = `
      <div class="dm-fx-groep-kop">Eenmalig</div>
      <div class="dm-fx-rij">${flitsen.map(knop).join('')}</div>
      <div class="dm-fx-groep-kop">Blijft staan</div>
      <div class="dm-fx-rij">${toestanden.map(knop).join('')}</div>
      <button class="dm-rust-loc-btn dm-fx-uit${_fxToestand ? '' : ' is-uit'}" data-fx="uit">${icon('x')} Scherm vrij</button>`;
    bak.querySelectorAll('[data-fx]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.fx;
      api.displayEffect(id).catch(() => _showToast('Effect kon niet worden afgevuurd'));
      // Alleen een toestand heeft een stand om te onthouden; een flits is weg
      // voor je hem hebt losgelaten.
      const f = lijst.find(x => x.id === id);
      if (id === 'uit') _fxToestand = null;
      else if (f?.soort === 'toestand') _fxToestand = (_fxToestand === id ? null : id);
      else return;
      if (_fxToestand === null && id !== 'uit') api.displayEffect('uit').catch(() => {});
      bak.querySelectorAll('.dm-fx-knop').forEach(x => x.classList.toggle('is-actief', x.dataset.fx === _fxToestand));
      bak.querySelector('.dm-fx-uit')?.classList.toggle('is-uit', !_fxToestand);
    }));
  }).catch(() => {
    const bak = document.getElementById('dm-sfeer-fx');
    if (bak) bak.innerHTML = '<p class="dm-hint" style="opacity:.6;margin:0">Effecten konden niet worden geladen.</p>';
  });
  setTimeout(() => {
    const sluit = (e) => {
      if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', sluit); }
    };
    document.addEventListener('click', sluit);
  }, 0);
}

// Wat voorafging. Eén knop, één klein menu: welk verslag (standaard het
// laatste dat deze party kan terugzien), en dan afspelen op het tafelscherm of
// eerst zelf bekijken. De server bepaalt wat erin mag; dit menu kiest alleen.
async function _terugblikMenu(ev) {
  document.getElementById('dm-terugblik-menu')?.remove();
  const knop = ev?.currentTarget;
  if (!knop) return;
  const menu = document.createElement('div');
  menu.id = 'dm-terugblik-menu';
  menu.className = 'dm-rust-menu dm-terugblik-menu';
  menu.innerHTML = `
    <div class="dm-rust-menu-kop">Wat voorafging<span class="dm-sectie-hulp">${helpBtn('dm_terugblik')}</span></div>
    <div class="dm-terugblik-body"><p class="dm-hint" style="margin:0">Laden…</p></div>`;
  document.body.appendChild(menu);
  const plaats = () => {
    const r = knop.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(r.left - 80, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.bottom = `${window.innerHeight - r.top + 6}px`;
  };
  plaats();
  setTimeout(() => {
    const sluit = (e) => {
      if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', sluit); }
    };
    document.addEventListener('click', sluit);
  }, 0);

  let lijst = [];
  try { lijst = (await api.terugblikLijst()).verslagen || []; } catch { /* hieronder */ }
  const body = menu.querySelector('.dm-terugblik-body');
  if (!body) return;
  if (!lijst.length) {
    body.innerHTML = `<p class="dm-hint" style="margin:0">Deze party heeft nog geen zichtbaar sessieverslag om op terug te kijken.</p>`;
    plaats();
    return;
  }
  body.innerHTML = `
    <select class="dm-input dm-input-sm dm-terugblik-keuze">
      ${lijst.map((v, i) => `<option value="${esc(v.id)}"${i === 0 ? ' selected' : ''}>${esc(v.titel)}${v.akte ? ` — ${esc(v.akte)}` : ''}${v.datum ? ` (${esc(v.datum)})` : ''}</option>`).join('')}
    </select>
    <div class="dm-terugblik-knoppen">
      <button class="dm-btn dm-btn-primary dm-btn-sm" data-tb="tafel">${icon('monitor')} Op het tafelscherm</button>
      <button class="dm-btn dm-btn-ghost dm-btn-sm" data-tb="zelf">${icon('eye')} Zelf bekijken</button>
    </div>`;
  plaats();
  body.querySelectorAll('[data-tb]').forEach(b => b.addEventListener('click', () => {
    const sessieId = body.querySelector('.dm-terugblik-keuze').value;
    menu.remove();
    _terugblikSpeel(sessieId, b.dataset.tb === 'zelf');
  }));
}

async function _terugblikSpeel(sessieId, zelf) {
  try {
    const tb = await api.terugblik({ sessieId, voorbeeld: !!zelf });
    if (zelf) window._terugblikCinematic?.(tb, { voorbeeld: true });
    else _showToast(`${icon('hourglass')} De terugblik speelt op het tafelscherm`);
  } catch (e) {
    _showToast(e?.message || 'De terugblik kon niet worden gestart');
  }
}
window._terugblikSpeel = _terugblikSpeel;

// Rustmenu. Vier losse icoontjes naast elkaar (boom, bierpul, maan, bliksem)
// lieten zich niet raden: welke is nu de locatie en welke de duur? Eén knop die
// een menu opent waarin je eerst de plek en dan de soort rust kiest.
function _rustMenu(ev) {
  document.getElementById('dm-rust-menu')?.remove();
  const knop = ev?.currentTarget;
  if (!knop) return;
  const herbergNaam = window.app?.state?.meta?.herberg?.naam || 'De herberg';
  const loc = window._dmRustLocatie || 'veld';
  const menu = document.createElement('div');
  menu.id = 'dm-rust-menu';
  menu.className = 'dm-rust-menu';
  menu.innerHTML = `
    <div class="dm-rust-menu-kop">Waar rust de party?</div>
    <div class="dm-rust-menu-loc">
      <button class="dm-rust-loc-btn${loc === 'veld' ? ' is-actief' : ''}" data-loc="veld">${icon('tree-pine')} In het veld</button>
      <button class="dm-rust-loc-btn${loc === 'herberg' ? ' is-actief' : ''}" data-loc="herberg"
        title="${esc(herbergNaam)}">${icon('beer')} In de herberg</button>
    </div>
    <div class="dm-rust-menu-kop">Wat voor rust?</div>
    <button class="dm-rust-start" data-type="long">${icon('moon')} <strong>Long Rest</strong></button>
    <button class="dm-rust-start" data-type="short">${icon('zap')} <strong>Short Rest</strong></button>`;
  document.body.appendChild(menu);
  // Boven of onder de knop, afhankelijk van waar die staat. Het menu hing altijd
  // bóven de knop — goed voor de regie-balk onderin, maar de rustknop in de
  // kopbalk duwde hem daarmee van het scherm af.
  const r = knop.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8))}px`;
  if (r.top < window.innerHeight / 2) {
    menu.style.top = `${r.bottom + 6}px`;
    menu.style.bottom = 'auto';
  } else {
    menu.style.bottom = `${window.innerHeight - r.top + 6}px`;
    menu.style.top = 'auto';
  }

  menu.querySelectorAll('.dm-rust-loc-btn').forEach(b => b.addEventListener('click', () => {
    window._dmRustKiesLoc?.(b.dataset.loc);
    menu.querySelectorAll('.dm-rust-loc-btn').forEach(x => x.classList.toggle('is-actief', x === b));
  }));
  menu.querySelectorAll('.dm-rust-start').forEach(b => b.addEventListener('click', () => {
    menu.remove();
    window._dmRust?.(b.dataset.type, window._dmRustLocatie || 'veld');
  }));
  // Klik ernaast sluit; de openingsklik zelf niet meteen meepakken.
  setTimeout(() => {
    const sluit = (e) => {
      if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', sluit); }
    };
    document.addEventListener('click', sluit);
  }, 0);
}

// ── Akte pauzeren en hervatten ──────────────────────────────────────────────
// Een sessie eindigt zelden op het einde van een akte. Pauzeren legt het moment
// vast (HP als wónd, level, temp-HP); bij het heropenen toont de balk wat er
// sindsdien veranderd is en beslis jij per personage wat je overneemt.
// Open de printbare character sheets van een groep in een nieuw tabblad. De
// server rendert een blad per speler; de DM drukt op print (of bewaart als pdf)
// en de hele party gaat met vers papier naar huis. window.open i.p.v. fetch,
// zodat de browser zelf het printdialoog kan tonen.
function _sheetsPrint(groep) {
  const gid = groep || window._activeGroupId || '';
  window.open(`/api/party/sheets${gid ? `?groep=${encodeURIComponent(gid)}` : ''}`, '_blank', 'noopener');
}

async function _regieBalkPauze() {
  if (!_rbChapter) return;
  if (!confirm(`Akte "${_rbTitle}" pauzeren?\n\nDe voortgang en de HP van de party worden vastgelegd, zodat je later kunt hervatten.`)) return;
  try {
    const groep = _rbGroep;
    // Waar je stopte hoort bij het pauzeren: volgende week open je de akte en
    // hoef je niet te zoeken.
    await _ladeBladwijzerBijPauze();
    const r = await api.pauzeerAkte(_rbChapter, groep);
    _showToast(`${icon('pause')} Akte gepauzeerd — ${r.personages} personage(s) vastgelegd.`);
    window.dmPanel.regieBalkClose();
    // Eind van de sessie is hét moment voor verse sheets: het level, de HP en de
    // boedel staan nu op hun definitieve stand.
    if (confirm('Akte gepauzeerd.\n\nNieuwe character sheets voor de party klaarzetten om te printen?')) {
      _sheetsPrint(groep);
    }
  } catch (e) {
    _showToast('Pauzeren mislukt: ' + e.message);
  }
}

let _hervatData = null;   // { akte, groep, pauze } zolang het scherm open staat

function _toonHervatScherm(akte, pauze) {
  _hervatData = { akte, groep: _rbGroep, pauze };
  const rijen = Object.entries(pauze.personages || {}).map(([cid, p]) => {
    const nuMax   = p.nuMax ?? p.hpMax;
    const voorstel = (p.wond != null && nuMax) ? Math.max(0, Math.min(nuMax, nuMax - p.wond)) : null;
    // Alleen markeren wat er écht toe doet: een gewijzigd maximum of level
    // betekent dat het personage tussendoor is doorgegroeid.
    const gegroeid = (p.nuMax != null && p.hpMax != null && p.nuMax !== p.hpMax)
                  || (p.nuLevel != null && p.level != null && p.nuLevel !== p.level);
    const ongewijzigd = p.nuCur === p.hpCur && !gegroeid;
    return `
      <tr class="${gegroeid ? 'hervat-gegroeid' : ''}">
        <td><label><input type="checkbox" class="hervat-check" value="${esc(cid)}"
              ${voorstel == null ? 'disabled' : ''}> ${esc(p.naam || cid)}</label></td>
        <td>${p.hpCur ?? '—'}/${p.hpMax ?? '—'}${p.level != null ? ` <span class="dm-hint">L${p.level}</span>` : ''}</td>
        <td>${p.nuCur ?? '—'}/${nuMax ?? '—'}${p.nuLevel != null ? ` <span class="dm-hint">L${p.nuLevel}</span>` : ''}</td>
        <td><strong>${voorstel == null ? '—' : `${voorstel}/${nuMax}`}</strong>
            ${p.wond != null ? `<span class="dm-hint"> (wond ${p.wond})</span>` : ''}</td>
        <td class="dm-hint">${gegroeid ? 'doorgegroeid' : ongewijzigd ? 'onveranderd' : ''}</td>
      </tr>`;
  }).join('');

  const wanneer = new Date(pauze.op).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' });
  window.app.openModal('Akte hervatten', `gepauzeerd op ${wanneer}`, `
    <p class="dm-hint" style="margin:0 0 10px">
      De onthullingen die je al deed staan er nog. Hieronder zie je de HP zoals die was
      toen je pauzeerde, wat er nu staat, en wat het zou worden als je de <em>wond</em>
      overneemt. Vink alleen aan wat je wilt terugzetten — heeft de party tussendoor
      gerust of doorgespeeld, laat het dan leeg.
    </p>
    <table class="hervat-tabel">
      <thead><tr><th>Personage</th><th>Bij pauze</th><th>Nu</th><th>Wordt</th><th></th></tr></thead>
      <tbody>${rijen || '<tr><td colspan="5" class="dm-hint">Geen personages vastgelegd.</td></tr>'}</tbody>
    </table>
    <div class="dm-feature-row" style="margin-top:12px">
      <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.akteHervatToepassen()">${icon('check')} Hervatten</button>
      <span class="dm-hint">Niets aangevinkt? Dan wordt alleen het pauze-moment gewist.</span>
    </div>`);
}

async function _akteHervatToepassen() {
  if (!_hervatData) return;
  const gekozen = [...document.querySelectorAll('.hervat-check:checked')].map(x => x.value);
  try {
    const r = await api.hervatAkte(_hervatData.akte, gekozen, _hervatData.groep);
    _showToast(r.toegepast?.length
      ? `${icon('check')} Hervat — HP teruggezet voor ${r.toegepast.map(t => t.naam).join(', ')}.`
      : `${icon('check')} Hervat — HP ongewijzigd gelaten.`);
    window.app.closeModal?.();
    _hervatData = null;
  } catch (e) {
    _showToast('Hervatten mislukt: ' + e.message);
  }
}

// Rust-stap in de regie-balk: start de party-brede rust met de locatie van de stap.
function _regieBalkRust(itemId) {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item || item.type !== 'rust') return;
  window._dmRust?.(item.restType, item.locatie);
  _rbRevealed.add(itemId);
  _rbUpdateItem(itemId);
}

// Vondst-stap in de regie-balk: bouwt de verdeling en opent het lootvenster —
// dezelfde weg als het muntje in een dungeonkamer. Blijft klikbaar, want een
// kamer kan twee keer bezocht worden.
// Muziek starten vanuit de balk. De server weet waar het geluid uit moet komen
// (eigen apparaat of tafelscherm); hier hoeven we alleen te zeggen wat en of het
// moet blijven herhalen.
async function _regieBalkMuziek(itemId) {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item || item.type !== 'muziek' || !item.uri) return;
  try {
    await api.spotifySpeel({ uri: item.uri, herhaal: !!item.herhaal });
    _rbRevealed.add(itemId);
    _rbUpdateItem(itemId);
  } catch (e) {
    alert(e.message + (/gekoppeld/i.test(e.message) ? '\n\nKoppel Spotify bij Instellingen → Muziek.' : ''));
  }
}

async function _regieBalkLoot(itemId) {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item || item.type !== 'loot' || !item.lootId) return;
  try {
    await _lootVerdelingOpenen([item.lootId]);
    _rbRevealed.add(itemId);
    _rbUpdateItem(itemId);
  } catch (e) { alert('Kon de vondst niet onthullen: ' + e.message); }
}

// Brief-stap in de regie-balk: verstuur de brief naar de gekozen ontvanger(s).
// cinematic:true → speler krijgt de verzegelde-brief-reveal, tablet krijgt 'm groot
// via de brief:display-broadcast (server).
async function _regieBalkStuurBrief(itemId) {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item || item.type !== 'brief') return;
  _rbRevealed.add(itemId);
  _rbUpdateItem(itemId);
  try {
    const r = await api.sendPost({
      titel: item.titel || '', tekst: item.tekst || '', afzender: item.afzender || '',
      datum: item.datum || '', thema: item.thema || '',
      entityId: item.entityId || null, entityType: item.entityType || null,
      characterId: item.ontvangerType === 'speler' ? item.spelerId : null,
      groepId:     item.ontvangerType === 'groep'  ? item.groepId  : null,
      cinematic: true,
    });
    _showToast(`${icon('mail')} Brief verstuurd${r.created > 1 ? ` (${r.created} ontvangers)` : ''}.`);
  } catch (err) {
    _rbRevealed.delete(itemId);
    _rbUpdateItem(itemId);
    _showToast(`Kon de brief niet versturen: ${err.message}`);
  }
}

async function _revealRegieBalkItem(itemId, mode = 'visible') {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item) return;
  // Optimistic UI update
  _rbRevealed.add(itemId);
  _rbUpdateItem(itemId);
  // Perform actual reveal
  try {
    if (item.type === 'image') {
      await _revealImage(item.sessieId, item.fileId, item.caption);
    } else if (item.type === 'entity') {
      // mode = 'visible' (volledig) of 'vague' (vaag). Documenten liepen hier
      // langs een eigen route; sinds ze kaartjes zijn is dat dezelfde weg.
      await api.toggleVisibility(item.entityType, item.entityId, mode === 'vague' ? 'vague' : 'visible');
    } else if (item.type === 'encounter') {
      await api.startEncounter(item.encounterId);
      const combat = await api.startCombat();
      _combat = combat;
      _combatLoaded = true;
      _renderCombatOverlay(combat);
    } else if (item.type === 'dungeon') {
      const grp = window._activeGroupId;
      if (!grp) { alert('Geen actieve groep — kies eerst een groep.'); _rbRevealed.delete(itemId); _rbUpdateItem(itemId); return; }
      // Geef de groep eerst toegang tot de dungeon, onthul daarna eventueel de kamer.
      await api.grantDungeonAccess(item.dungeonId, grp);
      if (item.roomId) await api.revealDungeonRoom(item.dungeonId, { roomId: item.roomId, groupId: grp });
    } else if (item.type === 'missie') {
      // De klus komt op tafel: van Verborgen naar Beschikbaar, voor de groep die
      // nu speelt. Hoort hij bij een factie, dan staat hij daarna in haar
      // interieur en kan de party hem aanvragen.
      const grp = window._activeGroupId;
      if (!grp) { alert('Geen actieve groep — kies eerst een groep.'); _rbRevealed.delete(itemId); _rbUpdateItem(itemId); return; }
      await api.updateQuest(item.missieId, { status: 'actief', groepId: grp });
    }
    // Optioneel geluid bij deze reveal (speelt via de tablet; loop → ambiance).
    if (item.soundFileId) {
      api.revealSound({ fileId: item.soundFileId, label: item.soundLabel || '', loop: !!item.soundLoop }).catch(() => {});
    }
  } catch (err) {
    console.error('Regie-balk reveal failed', err);
  }
};

// Onthul het geheim van een entity-item (los van de zichtbaarheid van het kaartje).
async function _revealRegieBalkSecretItem(itemId) {
  const item = _rbScript.find(x => x.id === itemId);
  if (!item || item.type !== 'entity' || !item.entityType) return;
  try {
    await api.toggleSecret(item.entityType, item.entityId);
  } catch (err) {
    console.error('Regie-balk geheim-reveal failed', err);
  }
};

// Onthul het eerstvolgende nog niet-onthulde item (volledig).
function _revealRegieBalkNext() {
  const next = _rbScript.find(x => !_rbRevealed.has(x.id));
  if (next) _revealRegieBalkItem(next.id);
}

// ── Namen ──

const NAMEN_MAN = [
  'Anwar','Adonai','Aleksandre','Alerik','Andrias','Azad','Bovin','Boaz','Bjarte','Bruno',
  'Bernt','Borys','Caj','Caspar','Corin','Corné','Crispijn','Caleb','Darick','Dax',
  'Daïn','Déclan','Dorian','Duc','Edvin','Everhard','Egidius','Ewoud','Emre','Ezra',
  'Floris','Feliks','Florian','Friedrich','Fernando','Foppe','Gilles','Gerloff','Gydeon','Gérian',
  'Garbann','Geordi','Hindrik','Haico','Halewyn','Hessel','Heyn','Hamed','Illko','Ilaij',
  'Iggy','Ide','Ieper','Igo','Jaron','Joric','Jilles','Jeftha','Jent','Julyan',
  'Koa','Kéano','Krein','Kjalt','Koobe','Karelt','Lennaert','Lodewijck','Levv','Lucka',
  'Lénox','Liam','Mikäel','Miro','Magnuss','Maksymilian','Matz','Morits','Nathaniël','Nouwt',
  'Nikolas','Nadyr','Nils','Nox','Okke','Olievir','Oskar','Olav','Obel','Offelix',
  'Pepyn','Phillip','Pier','Pym','Paster','Pont','Quinten','Qais','Quillan','Qusai',
  'Querijn','Qean','Reinaut','Ralph','Reda','Romeo','Rohan','Raphael','Samuel','Stein',
  'Sébastian','Silas','Saul','Silvan','Timon','Tij','Tomas','Tobian','Tygo','Teo',
  'Ubaida','Uriel','Ulysse','Uzaan','Udo','Ulrich','Viktor','Valentein','Vincent','Vihan',
  'Vigo','Vivix','Wilhelm','Wolf','Wessel','Ward','Walter','Wiebe','Xander','Xavier',
  'Xeno','Xylian','Xristos','Xyan','Yves','Yosua','Youp','Yoran','Yoeri','Yvo',
  'Zacharias','Zeger','Zebb','Zeth','Zenno','Zeijn','Adam','Artur','Beer','Bastian',
  'Cristoffel','Cornelis','Dariusz','Denis','Edvard','Erik','Frederic','Frank','Gerardus','Gabriël',
  'Harman','Hubertus','Immanuël','Ivan','Jonas','Julius','Lars','Lukas','Manuel','Max',
  'Nicodemus','Natan','Otis','Oost','Petrus','Pjotr','Rinse','Rutcher','Sven','Sam',
  'Thalbin','Teunn','Valdemar','Vlas','Wynant','Wilvis','Anne','Ato','Bela','Broer',
];

const NAMEN_VROUW = [
  'Alyssa','Adriana','Alissia','Alma','Amira','Ava','Batelihem','Bianka','Bregt','Bauca',
  'Brenn','Bethile','Catoo','Chiara','Corinde','Calina','Celeste','Ciarian','Dalisha','Dilruz',
  'Danaë','Dilfuze','Dyjonna','Deza','Ester','Evie','Erna','Emmey','Euphemia','Elina',
  'Fyn','Fenne','Femmigje','Freyda','Flora','Fieke','Geke','Godelyve','Gabri','Gerdien',
  'Giraleth','Geah','Hyncke','Hanrah','Hermijn','Heidie','Hugorien','Houke','Izanne','Isamijn',
  'Ineau','Imme','Imelda','Isadore','Janna','Jolijn','Jyldou','Josja','Jhade','Juliët',
  'Kyana','Kazja','Kae','Kieki','Klarra','Kess','Lavynia','Livy','Linn','Loren',
  'Lux','Lisalot','Manon','Marte','Miralle','Marica','Mathilde','Madelinde','Noralie','Nell',
  'Néla','Nhaomi','Nilsa','Noctis','Olívia','Odette','Oxandra','Ozymandea','Orda','Ophelia',
  'Penélopé','Pukk','Philau','Pomme','Philinda','Pien','Quinn','Quirine','Qiqi','Qwen',
  'Quilla','Qea','Rita','Rebekka','Rhune','Romy','Ruth','Rana','Sofia','Sarah',
  'Stelle','Salomé','Sera','Selinda','Tara','Tirze','Tessel','Talina','Toska','Tea',
  'Ulrike','Ula','Udou','Uma','Uriëlle','Ulissa','Viktoria','Valérie','Vivienne','Vyolett',
  'Veere','Vesper','Wycke','Willeminke','Wilo','Wende','Welmoeth','Wiktoria','Xanthe','Ximena',
  'Xeni','Xziva','Xrista','Xyana','Yasmijn','Yfke','Ylvana','Ylse','Yvette','Yrsa',
  'Zora','Zonne','Zafira','Zhara','Zoë','Zarah','Amelia','Aurora','Belle','Benthilde',
  'Crista','Cornelia','Deborah','Do','Elif','Evelinde','Fleure','Filippa','Griet','Gabriëlle',
  'Hanne','Hoop','Ira','Ida','Joa','Juna','Luna','Larah','Marlijn','Martina',
  'Nohr','Nadine','Otisse','Ooste','Petra','Puk','Roos','Renske','Sandra','Saïre',
  'Thalia','Tooske','Veste','Vlasse','Winanda','Wilke','Anne','Arya','Beaune','Bolleke',
];

const NAMEN_ACHTERNAAM = [
  'Smidshamer','Molenaar','Timmerveen','Touwslager','Bakkerwijck','Brouwerslot','Zilveraar','Gildemaer',
  'Kaarsdraaier','Wijnschroef','Bontmakers','Vuurslager','Lichtvanger','Tiggelhouer','Kuiperbosch','Hoefsmit',
  'Zwaarddrager','Schaarwever','Vismanger','Leerlooier','van Amberwoud','Medewegheyk','Donderheijer',
  'Evermijnse','van Lhute','Maenfortuijn','van \'t Ravenbosch','Schemerzeeuw','Stormhavik','Wervelander',
  'Wraklandsmeer','Maensloot','Kalkwind','van Wrakstrand','van Everrust','Amberwijk','van Medewege',
  'Moorhave','Elzenrede','van Zonsdal','Vossenhoef','Wintergout','Drifthout','Hazeling','Stormvlag',
  'Maenvliet','Merenthout','IJsklauw','van Stormboei','Wolkenvang','Zilvervlinder','Goudvalk','Korenwint',
  'van Eikelgaart','Wolfwacht','van Zonneroos','Sterrenbosch','Spreeuwbeek','Lakerheide','Kanthorst',
  'Regenruiter','Smaragt','Zonnespeer','Sterrenwijck','Demsterwout','Wraklicht','Wervelvelder','Cruysvaer',
  'Valkernis','Nachtveen','IJzermist','Zilverburcht','Duisterhave','Sterretoor','Donderhelm','Stormheeste',
  'Kraakzwaard','Vlammeling','Schimvlug','Sneeuwhart','Bronsruiter','van Lichtval','Zoutgroeve',
  'Kwartelhout','Zonnewachter','Hamerhout','Waltvlug','Duiventil','Achtermaans','Rotsvast',
  'van Donkelburcht','van Straelweide','Klifwacht','Sluimerhoff','Stokzwaan','van Edelsee',
  'Goutschilt','Stroomvaert','van Hofflander','Gloedt',
];

// ── Weersgenerator ────────────────────────────────────────────────────────────

let _weerSeizoen = 'Lente';

function _weerSeason(btn) {
  _weerSeizoen = btn.dataset.season;
  // Kiezen ís gooien: met vier seizoensknoppen was een aparte dobbelknop een
  // extra handeling zonder een keuze erin. Nog eens klikken geeft een nieuwe
  // worp voor hetzelfde seizoen.
  setTimeout(() => _weerGenereer(), 0);
  document.querySelectorAll('.dm-weer-season-btn').forEach(b => {
    const aan = b === btn;
    b.classList.toggle('dm-btn-primary', aan);
    b.classList.toggle('dm-btn-ghost', !aan);
  });
};

const _WEER = {
  Lente: {
    temp:   [[25,'Vriezend (-5°C)'], [50,'Koud (3°C)'], [80,'Fris (10°C)'], [100,'Mild (16°C)']],
    neersl: [[40,'Geen'], [60,'Motregen'], [80,'Regen'], [95,'Stortregen'], [100,'Hagel']],
    wind:   [[50,'Windstil'], [80,'Bries'], [95,'Matige wind'], [100,'Stormachtig']],
  },
  Zomer: {
    temp:   [[10,'Fris (14°C)'], [30,'Mild (19°C)'], [65,'Warm (25°C)'], [90,'Heet (30°C)'], [100,'Snikheet (36°C)']],
    neersl: [[60,'Geen'], [75,'Lichte bui'], [90,'Onweersbui'], [100,'Stortregen']],
    wind:   [[60,'Windstil'], [85,'Bries'], [97,'Matige wind'], [100,'Stormachtig']],
  },
  Herfst: {
    temp:   [[20,'Vriezend (-2°C)'], [50,'Koud (5°C)'], [80,'Fris (11°C)'], [100,'Mild (16°C)']],
    neersl: [[30,'Geen'], [55,'Motregen'], [75,'Regen'], [90,'Stortregen'], [100,'Hagel']],
    wind:   [[35,'Windstil'], [65,'Bries'], [88,'Matige wind'], [100,'Stormachtig']],
  },
  Winter: {
    temp:   [[40,'Vriezend (-8°C)'], [70,'IJskoud (-2°C)'], [90,'Koud (2°C)'], [100,'Fris (7°C)']],
    neersl: [[35,'Geen'], [55,'Sneeuw'], [75,'Zware sneeuwval'], [90,'IJzel'], [100,'Blizzard']],
    wind:   [[25,'Windstil'], [55,'Bries'], [80,'Matige wind'], [100,'Stormachtig']],
  },
};

const _WEER_BIJZONDER = ['Dichte mist', 'Regenboog', 'Hevige onweersbui', 'IJzel', 'Hittegolf', 'Hagelbui', 'Zandstorm', 'Vlokkensneeuw'];

function _weerRoll(tabel) {
  const d = Math.floor(Math.random() * 100) + 1;
  for (const [grens, label] of tabel) {
    if (d <= grens) return label;
  }
  return tabel[tabel.length - 1][1];
};

function _weerWorp() {
  const s = _WEER[_weerSeizoen];
  return {
    temp: _weerRoll(s.temp), neersl: _weerRoll(s.neersl), wind: _weerRoll(s.wind),
    bijz: Math.random() < 0.1 ? _WEER_BIJZONDER[Math.floor(Math.random() * _WEER_BIJZONDER.length)] : '',
  };
}
const _weerTrek = () => { const w = _weerWorp(); return [w.temp, `Neerslag: ${w.neersl.toLowerCase()}`, `Wind: ${w.wind.toLowerCase()}`, w.bijz].filter(Boolean); };

function _weerGenereer() {
  const w = _weerWorp(), { temp, neersl, wind } = w, bijz = w.bijz ? ' — ' + w.bijz : '';
  // Stond als `🌡 … 💧 … 🌬 …`. Een woord zegt hier meer dan een pictogram:
  // "Neerslag: geen" is meteen duidelijk, een druppel vraagt uitleg.
  const result = `<strong>${temp}</strong> &nbsp;·&nbsp; Neerslag: ${neersl} &nbsp;·&nbsp; Wind: ${wind}${bijz}`;
  const el = document.getElementById('dm-weer-result');
  if (el) { el.innerHTML = result; el.classList.remove('hidden'); }
};

// ── Naamgenerator ─────────────────────────────────────────────────────────────

const _naamTrek = (geslacht) => {
  const uit = (l) => l[Math.floor(Math.random() * l.length)];
  return [uit(geslacht === 'm' ? NAMEN_MAN : NAMEN_VROUW), uit(NAMEN_ACHTERNAAM)];
};
function _naamGenereer(geslacht) {
  const [voornaam, achternaam] = _naamTrek(geslacht);
  const el = document.getElementById('dm-naam-result');
  if (el) {
    el.className = 'dm-naam-result';
    void el.offsetWidth;
    el.className = 'dm-naam-result dm-naam-reveal';
    el.innerHTML = `${voornaam}<span class="dm-naam-achter"> ${achternaam}</span>`;
  }
};

// ── Tafels ──

async function _loadAndRenderTafels() {
  try {
    _tables = await api.listTables();
  } catch { _tables = []; }
  _renderTafels();
};

function _renderTafels() {
  const el = document.getElementById('dm-tafels-content');
  if (!el) return;
  if (_editingTableId !== null) { _renderTafelEditor(el); return; }

  const sortedTables = [..._tables].sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }));
  const hasTables = sortedTables.length > 0;
  el.innerHTML = `
    ${_dmTabHead({ icon: 'dice', title: 'Tafels', sub: 'rollen op een lijst', actions: helpBtn('dm_tafels') })}
    <div class="dm-feature-section dm-namen-section">
      <div class="dm-section-label">Namen<span class="dm-sectie-hulp">${helpBtn('dm_tafels_namen')}</span></div>
      <div class="dm-feature-row">
        <!-- Het woord zegt het al; het teken ervoor zei het nog eens. -->
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.naamGenereer('m')" title="Trek een mannennaam">Mannennaam</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.naamGenereer('v')" title="Trek een vrouwennaam">Vrouwennaam</button>
      </div>
      <div id="dm-naam-result" class="dm-naam-result"></div>
    </div>
    <div class="dm-feature-section">
      <div class="dm-section-label">Weer<span class="dm-sectie-hulp">${helpBtn('dm_tafels_weer')}</span></div>
      <div class="dm-feature-row">
        <div class="dm-weer-seasons" id="dm-weer-seasons">
          <!-- Stonden hier als 🌸☀️🍂❄️. Emoji horen niet in de uitvoer (en de
               sprite heeft geen zon of sneeuwvlok), maar belangrijker: vier
               seizoensnamen lezen sneller dan vier plaatjes waarvan je er twee
               moet raden. De titel stond er toch al. -->
          ${['Lente','Zomer','Herfst','Winter'].map(s =>
            `<button class="dm-btn dm-btn-sm dm-weer-season-btn ${s === _weerSeizoen ? 'dm-btn-primary' : 'dm-btn-ghost'}" data-season="${s}"
               title="Gooi het weer voor ${s.toLowerCase()} — nog eens klikken geeft een nieuwe worp"
               onclick="window.dmPanel.weerSeason(this)">${s}</button>`).join('')}
        </div>
      </div>
      <div id="dm-weer-result" class="dm-tabel-result hidden"></div>
    </div>
    <div class="dm-feature-section">
      <div class="dm-section-label">Tabellen<span class="dm-sectie-hulp">${helpBtn('dm_tafels_tabellen')}</span></div>
      ${hasTables ? `
        <div class="dm-feature-row">
          <select id="dm-tabel-select" class="dm-select" onchange="window.dmPanel.tabelSelect(this.value)">
            ${sortedTables.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <div id="dm-tabel-result" class="dm-tabel-result hidden"></div>
        <div class="dm-feature-row">
          <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.tabelRoll()" title="Gooi op deze tafel">${icon('dice',{cls:'icon-gi'})} Gooien</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.tabelEdit(document.getElementById('dm-tabel-select').value)" title="Deze tafel bewerken">${icon('pencil')} Bewerken</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window.dmPanel.tabelDelete(document.getElementById('dm-tabel-select').value)" title="Deze tafel verwijderen">${icon('trash')} Verwijderen</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.tabelNew()" style="margin-left:auto" title="Een nieuwe tafel maken">${icon('plus')} Nieuwe tafel</button>
        </div>
      ` : `
        <p class="dm-hint">Nog geen tabellen aangemaakt.</p>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.tabelNew()" title="Een nieuwe tafel maken">${icon('plus')} Nieuwe tafel</button>
      `}
    </div>
  `;

};

function _renderTafelEditor(el) {
  const isNew = _editingTableId === '__new__';
  const table = isNew ? { name: '', type: _editingTableType, entries: [], first: [], last: [] }
                      : _tables.find(t => t.id === _editingTableId) || { name: '', type: 'simple', entries: [] };
  const dobbel = String(table.dobbel || 'd100');
  // When first opening editor, set _editingTableType from existing table
  if (!isNew && _editingTableType !== table.type) { /* preserve current user selection */ }
  const isCombined = _editingTableType === 'combined';
  // _editingTableType is leading (set via tabelTypeChange or tabelEdit)
  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input id="dm-tbl-name" class="dm-input" value="${esc(table.name)}" placeholder="Naam van de tafel…">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Type</label>
        <select id="dm-tbl-type" class="dm-select" onchange="window.dmPanel.tabelTypeChange(this.value)">
          <option value="simple"   ${_editingTableType === 'simple'   ? 'selected' : ''}>Gewoon</option>
          <option value="weighted" ${_editingTableType === 'weighted' ? 'selected' : ''}>Gewogen</option>
          <option value="combined" ${_editingTableType === 'combined' ? 'selected' : ''}>Combinatie</option>
        </select>
      </div>
      ${_editingTableType === 'weighted' ? `
        <div class="dm-form-row">
          <label class="dm-form-label">Dobbelsteen</label>
          <select id="dm-tbl-dobbel" class="dm-select">
            ${['d100', 'd20', 'd12', 'd10', 'd8', 'd6', 'd4']
              .map(d => `<option value="${d}" ${dobbel === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>` : ''}
      ${isCombined ? `
        <!-- Een combinatie trekt uit meerdere **bestaande** tafels en plakt de
             uitkomsten achter elkaar. Dat was eerder vastgeklonken aan twee
             lijstjes namen in deze tafel zelf; nu kun je er zoveel delen aan
             hangen als je wilt, en de onderdelen blijven los bruikbaar —
             dezelfde regel als overal: één plek, meerdere kanten. -->
        <div class="dm-form-row">
          <label class="dm-form-label">Delen — in deze volgorde achter elkaar geplakt</label>
          <div id="dm-tbl-delen">
            ${(_editingTableDelen.length ? _editingTableDelen : [''])
              .map((deelId, i) => `
              <div class="dm-feature-row" style="margin-bottom:4px">
                <select class="dm-select dm-tbl-deel" onchange="window.dmPanel.tabelDeel(${i}, this.value)">
                  <option value="">— kies een tafel —</option>
                  ${_tables.filter(t => t.type !== 'combined' && t.id !== _editingTableId)
                    .map(t => `<option value="${esc(t.id)}" ${deelId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
                </select>
                ${_editingTableDelen.length > 1 ? `<button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger"
                  onclick="window.dmPanel.tabelDeelWeg(${i})" title="Dit deel weghalen">${icon('x')}</button>` : ''}
              </div>`).join('')}
          </div>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.tabelDeelErbij()"
            title="Nog een tafel aan de combinatie hangen">${icon('plus')} Deel erbij</button>
        </div>
        ${(table.first || []).length || (table.last || []).length ? `
        <p class="dm-hint">Deze tafel heeft nog voor- en achternamen van de oude vorm; die blijven werken zolang je hier geen delen kiest.</p>` : ''}
      ` : _editingTableType === 'weighted' ? `
        <div class="dm-form-row">
          <label class="dm-form-label">Bereiken — <code>1-35: tekst</code>, één per regel. Eén getal mag ook: <code>7: tekst</code></label>
          <textarea id="dm-tbl-entries" class="dm-textarea" rows="10">${(table.entries || []).join('\n')}</textarea>
        </div>
      ` : `
        <div class="dm-form-row">
          <label class="dm-form-label">Regels (één per regel)</label>
          <textarea id="dm-tbl-entries" class="dm-textarea" rows="8">${(table.entries || []).join('\n')}</textarea>
        </div>
      `}
      <div class="dm-feature-row" style="margin-top:8px">
        <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.tabelSave('${isNew ? '__new__' : esc(_editingTableId)}')">${icon('save')} Opslaan</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.dmPanel.tabelCancel()" title="Annuleren">${icon('x')}</button>
      </div>
    </div>
  `;
};

function _renderTafelResult(results) {
  const el = document.getElementById('dm-tabel-result');
  if (!el) return;
  if (results === null) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  const items = Array.isArray(results) ? results : [results];
  el.innerHTML = items.map((r, i) =>
    `<span class="dm-tabel-result-text">${items.length > 1 ? `<span class="dm-tabel-num">${i + 1}.</span> ` : ''}${esc(r)}</span>`
  ).join('');
};

function _tabelRoll() {
  const sel = document.getElementById('dm-tabel-select');
  if (!sel) return;
  const table = _tables.find(t => t.id === sel.value);
  if (!table) return;
  // Eén rol-implementatie voor de hele app (tafels.js): de Tafels-tab, het
  // regieblok in een akte en de knop op een voorwerp rollen precies hetzelfde.
  const r = window.tafels.rol(table, _tables);
  const kop = r.worp ? `d${r.zijden}: ${r.worp} → ` : '';
  _renderTafelResult(r.regels.length > 1 ? r.regels : [kop + (r.regels[0] || '')]);
};

function _tabelEdit(id) {
  _editingTableId = id;
  const table = _tables.find(t => t.id === id);
  _editingTableType = table?.type || 'simple';
  // De delen van een combinatie als werkkopie; een tafel van de oude vorm
  // (voor- en achternamen) heeft er geen en begint met twee lege keuzes.
  _editingTableDelen = Array.isArray(table?.delen) && table.delen.length
    ? [...table.delen]
    : (table?.type === 'combined' ? ['', ''] : []);
  _renderTafels();
};

async function _tabelDelete(id) {
  const table = _tables.find(t => t.id === id);
  if (!table) return;
  if (!confirm(`Tafel "${table.name}" verwijderen?`)) return;
  try {
    await api.deleteTable(id);
    _tables = _tables.filter(t => t.id !== id);
    _renderTafels();
  } catch (e) { alert('Fout: ' + e.message); }
};

async function _tabelSave(idOrNew) {
  const name    = document.getElementById('dm-tbl-name')?.value.trim();
  const type    = document.getElementById('dm-tbl-type')?.value || 'simple';
  const isComb  = type === 'combined';
  const entries = isComb ? [] : (document.getElementById('dm-tbl-entries')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
  const delen   = isComb ? _editingTableDelen.filter(Boolean) : [];
  if (!name) { alert('Voer een naam in.'); return; }
  if (isComb && delen.length < 2) { alert('Een combinatie heeft minstens twee delen nodig.'); return; }
  const dobbel = type === 'weighted' ? (document.getElementById('dm-tbl-dobbel')?.value || 'd100') : '';
  const data = { name, type, entries, delen, ...(dobbel ? { dobbel } : {}) };
  try {
    if (idOrNew === '__new__') {
      const t = await api.createTable(data);
      _tables.push(t);
    } else {
      const t = await api.updateTable(idOrNew, data);
      const idx = _tables.findIndex(x => x.id === idOrNew);
      if (idx !== -1) _tables[idx] = t;
    }
    _editingTableId = null;
    if (_tafelTerug()) return;      // kwam je van een dienst? dan ga je terug
    _renderTafels();
  } catch (e) { alert('Fout: ' + e.message); }
};

function _tabelNew() {
  _editingTableId = '__new__';
  _editingTableType = 'simple';
  _editingTableDelen = ['', ''];
  _renderTafels();
};

// ── Monsters ──

// Statblock helpers
function _sbMod(score) {
  const m = Math.floor(((score || 10) - 10) / 2);
  return (m >= 0 ? '+' : '') + m;
};

function _sbMdLine(text) {
  return (text || '').replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
};

function _sbMdBlock(text) {
  return (text || '').split('\n').filter(l => l.trim())
    .map(l => `<p class="sb-p">${_sbMdLine(esc(l))}</p>`).join('');
};

function _hasStatblock(m) {
  if (!m?.statblock) return false;
  const sb = m.statblock;
  return !!(sb.type || sb.ac || sb.hp || sb.traits || sb.actions ||
    sb.str || sb.dex || sb.con || sb.int || sb.wis || sb.cha);
};

// Delegeert naar de gedeelde getierde render (feature #3). DM ziet altijd alles.
function _statblockHtml(m) {
  return renderStatblock(m, { niveau: 'volledig' });
};

function _showStatblock(mId) {
  const m = _monsters.find(x => x.id === mId);
  if (!m) return;
  const sb = m.statblock || {};
  const subtitle = [sb.size, sb.type, sb.alignment].filter(Boolean).join(' ');
  window.app.openModal(m.name, subtitle, _statblockHtml(m));
  window.spreuken?.linkInDom?.(document.getElementById('m-body'));
};

function _showStatblockForCombatant(cId) {
  const c = _combat?.combatants?.find(x => x.id === cId);
  if (!c) return;
  const preset = c.presetId ? _monsters.find(x => x.id === c.presetId) : null;
  const m = preset || { name: c.name, maxHp: c.maxHp, statblock: c.statblock };
  const sb = m.statblock || {};
  const subtitle = [sb.size, sb.type, sb.alignment].filter(Boolean).join(' ');
  window.app.openModal(m.name, subtitle, _statblockHtml(m));
  window.spreuken?.linkInDom?.(document.getElementById('m-body'));
};

// **Hetzelfde formulier als op een personagekaartje.** Dit was een eigen,
// plattere versie: geen sectiekoppen, geen Gear, geen Bonus Actions, geen Lair
// Actions, en een los tekstveld voor Creature Type waar het kaartje een
// keuzelijst heeft. Twee formulieren voor hetzelfde ding lopen uit elkaar, en
// dat wás ook gebeurd — vandaar dat de velden nu uit `render-campagne.js`
// komen. Alleen de bouwstenen zijn van hier: die geven elk veld zijn eigen id
// (`dm-mon-sb-<sleutel>`), zodat `_readStatblockFromForm` ze terugvindt.
function _sbMonsterBouwstenen(sb) {
  const kop = (label) => label ? `<label class="dm-form-label">${label}</label>` : '';
  return {
    inp: (k, label, o = {}) => `
      <div class="dm-form-row">${kop(label)}
        <input id="dm-mon-sb-${k}" class="dm-input dm-input-sm${o.center ? ' dm-sb-mid' : ''}"
          value="${esc(sb[k] ?? '')}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>
      </div>`,
    sel: (k, label, opties) => `
      <div class="dm-form-row">${kop(label)}
        <select id="dm-mon-sb-${k}" class="dm-select dm-select-sm" style="width:100%">
          <option value="">—</option>
          ${opties.map(o => `<option value="${esc(o)}"${(sb[k] || '') === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}
        </select>
      </div>`,
    ta: (k, label, rows) => `
      <div class="dm-form-row">${kop(label)}
        ${window._fmtToolbarHtml?.(`dm-mon-sb-${k}`, { statblok: true }) || ''}
        <textarea id="dm-mon-sb-${k}" class="dm-input dm-sb-textarea" rows="${rows}"
          onkeydown="window._fmtKey(event)">${esc(sb[k] || '')}</textarea>
      </div>`,
    abil: (k) => `
      <div class="dm-sb-score-col">
        <label class="dm-form-label" style="text-align:center">${k.toUpperCase()}
          <span class="cs-mod" id="dm-mon-mod-${k}">${_sbMod(sb[k] ?? 10)}</span></label>
        <input id="dm-mon-sb-${k}" class="dm-input dm-input-sm dm-sb-mid" inputmode="numeric"
          value="${esc(sb[k] ?? 10)}" oninput="window._sbModUpdate('dm-mon-mod-${k}', this.value)">
      </div>`,
  };
}

function _statblockEditorHtml(sb) {
  const h = _sbMonsterBouwstenen(sb || {});
  return `
    <details class="dm-sb-editor" open>
      <summary class="dm-sb-summary">${icon('clipboard-list')} Statblock</summary>
      <div class="dm-sb-fields">
        ${window._sbCombatHtml?.(h) || ''}
        <div class="cs-sectiekop">Actions</div>
        ${window._sbActiesHtml?.(h) || ''}
      </div>
    </details>`;
};

function _readStatblockFromForm() {
  const v = k => document.getElementById('dm-mon-sb-' + k)?.value?.trim() || '';
  const n = k => parseInt(document.getElementById('dm-mon-sb-' + k)?.value) || 10;
  // `type` is hier de sleutel die `render-statblock.js` leest; het formulier
  // noemt hem `creatureType`, zoals op een kaartje. Eén van de twee moet de
  // vertaling doen en dat is deze regel — anders staat er op het ene scherm een
  // keuzelijst en op het andere niets.
  const sb = {
    size:                  v('size'),
    type:                  v('creatureType'),
    creatureType:          v('creatureType'),
    alignment:             v('alignment'),
    ac:                    v('ac'),
    hp:                    v('hp'),
    initiative:            v('initiative'),
    speed:                 v('speed'),
    str:                   n('str'),
    dex:                   n('dex'),
    con:                   n('con'),
    int:                   n('int'),
    wis:                   n('wis'),
    cha:                   n('cha'),
    profBonus:             v('profBonus'),
    savingThrows:          v('savingThrows'),
    skills:                v('skills'),
    gear:                  v('gear'),
    damageVulnerabilities: v('damageVulnerabilities'),
    damageResistances:     v('damageResistances'),
    damageImmunities:      v('damageImmunities'),
    conditionImmunities:   v('conditionImmunities'),
    senses:                v('senses'),
    languages:             v('languages'),
    cr:                    v('cr'),
    xp:                    parseInt(document.getElementById('dm-mon-sb-xp')?.value) || 0,
    traits:                v('traits'),
    actions:               v('actions'),
    bonusActions:          v('bonusActions'),
    reactions:             v('reactions'),
    legendaryActions:      v('legendaryActions'),
    lairActions:           v('lairActions'),
  };
  return sb;
};

async function _loadAndRenderMonsters() {
  try {
    const data = await api.listMonsters();
    _monsters = (data.monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'));
  } catch (e) {
    _monsters = [];
  }
  _renderMonsters();
};

function _monsterRow(m) {
  return `
    <div class="dm-monster-row">
      <div class="dm-monster-thumb dm-monster-thumb-empty">${icon('skull')}${m.imageId ? `<img src="${api.thumbUrl(m.imageId)}" alt=""${m.imgFocus ? ` style="object-position:${esc(m.imgFocus)}"` : ''} onerror="this.remove()">` : ''}</div>
      <div class="dm-monster-info">
        <span class="dm-monster-name">${esc(m.name)}${m.entityId ? ` <span class="dm-monster-bron" title="Komt van een personage-kaartje; bewerk het daar">van kaartje</span>` : ''}</span>
        <span class="dm-monster-meta">HP ${m.maxHp}${(() => { const ac = parseInt(m.statblock?.ac); return Number.isFinite(ac) ? ` · AC ${ac}` : ''; })()}</span>
      </div>
      <div class="dm-monster-actions">
        <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.monsterAddToCombat('${escArg(m.id)}')" title="Toevoegen aan gevecht">${icon('swords')}</button>
        ${_hasStatblock(m) ? `<button class="dm-btn dm-btn-sm" onclick="window.dmPanel.monsterStatblock('${escArg(m.id)}')" title="Statblock bekijken">${icon('clipboard-list')}</button>` : ''}
        <button class="dm-btn dm-btn-sm" onclick="window.dmPanel.monsterEdit('${escArg(m.id)}')" title="Bewerken">${icon('pencil')}</button>
        <button class="dm-btn dm-btn-sm dm-btn-danger-sm" onclick="window.dmPanel.monsterDelete('${escArg(m.id)}')" title="Verwijderen">${icon('x')}</button>
      </div>
    </div>`;
};

function _metaHk() {
  return window.app?.state?.meta?.hoofdstukken || {};
};

function _hkLabel(key) {
  // Consistent "Akte N · Titel" i.p.v. het handmatig getypte short-veld (dat inconsistent
  // "A5 · …" vs "H6 · …" bevatte). Gebruikt door monster-, encounter- én combat-filters.
  const hk = _metaHk();
  const v = hk[key];
  if (!v) return key;
  const title = v.title || (v.short || '').replace(/^[AH]?\d*\s*[·:.\-]?\s*/i, '').trim();
  if (Number.isFinite(v.num) && title) return `Akte ${v.num} · ${title}`;
  if (Number.isFinite(v.num))          return `Akte ${v.num}`;
  return v.short || title || key;
};

function _hkOptions(selectedKey) {
  const hk = _metaHk();
  return Object.entries(hk)
    .sort(([, a], [, b]) => a.num - b.num)
    .map(([k, v]) => `<option value="${esc(k)}"${selectedKey === k ? ' selected' : ''}>${esc(v.short)}</option>`)
    .join('');
};

const MONSTER_PAGE_SIZE = 20;

// Waar de monster-editor nu staat. Normaal de Meesterkamer-tab, maar het
// bestiarium leent hem als venster — zie `monsterModal`. Eén editor dus, twee
// plekken; een tweede formulier zou meteen uit de pas gaan lopen.
let _monsterEditorHost = null;

// Monster-ids per akte: wat de akte zelf noemt, plus wat er in haar encounters
// staat. Een monster mag in meerdere aktes voorkomen — een wolf is een wolf.
function _monstersPerAkte() {
  const uit = {};
  const zet = (key, id) => { if (!key || !id) return; (uit[key] = uit[key] || new Set()).add(id); };
  const hk = _metaHk();
  for (const [key, info] of Object.entries(hk)) for (const id of (info?.monsters || [])) zet(key, id);
  for (const e of (_encounters || [])) for (const r of (e.monsters || [])) zet(e.akteId, r.monsterId);
  return uit;
}

function _renderMonsters() {
  if (_monsterEditorHost) {
    // Het venster toont alleen de editor. Is die klaar, dan sluit het venster.
    if (_editingMonsterId === null) { _monsterModalKlaar(); return; }
    // `contains` is niet genoeg: het sluiten van een venster laat de markup in
    // de DOM staan. Sluit je met het kruisje of Esc, dan bleef de editor dus in
    // een onzichtbaar venster tekenen en leek het potlood in de Meesterkamer
    // niets te doen. `offsetParent` zegt of hij écht in beeld staat.
    if (_monsterEditorHost.offsetParent !== null) { _renderMonsterEditor(_monsterEditorHost); return; }
    _monsterEditorHost = null;
  }
  const el = document.getElementById('dm-monsters-content');
  if (!el) return;
  if (_editingMonsterId !== null) { _renderMonsterEditor(el); return; }

  const hk = _metaHk();
  // Welke monsters bij een akte horen staat niet meer op het monster (`chapter`
  // is vervallen) maar aan de aktekant: `meta.hoofdstukken[key].monsters`, plus
  // alles wat de encounters van die akte gebruiken. Eén plek om te beheren,
  // twee bronnen om uit te lezen — zoals bij de betrokkenen.
  const perAkte = _monstersPerAkte();
  const usedKeys = Object.keys(perAkte)
    .filter(k => perAkte[k].size)
    .sort((a, b) => (hk[a]?.num ?? 99) - (hk[b]?.num ?? 99));

  // Filter + sort alphabetically
  const inFilter = _monsterChapterFilter ? perAkte[_monsterChapterFilter] : null;
  const filtered = (inFilter
    ? _monsters.filter(m => inFilter.has(m.id))
    : _monsters.slice()
  ).sort((a, b) => a.name.localeCompare(b.name, 'nl'));

  const totalPages = Math.max(1, Math.ceil(filtered.length / MONSTER_PAGE_SIZE));
  if (_monsterPage >= totalPages) _monsterPage = totalPages - 1;
  if (_monsterPage < 0) _monsterPage = 0;

  const pageItems = filtered.slice(_monsterPage * MONSTER_PAGE_SIZE, (_monsterPage + 1) * MONSTER_PAGE_SIZE);

  let listHtml;
  if (_monsters.length === 0) {
    listHtml = `<p class="dm-hint">Nog geen monsters. Voeg er een toe met +.</p>`;
  } else if (filtered.length === 0) {
    listHtml = `<p class="dm-hint">Geen monsters in dit hoofdstuk.</p>`;
  } else {
    listHtml = `<div class="dm-monster-list">${pageItems.map(_monsterRow).join('')}</div>`;
  }

  const paginationHtml = totalPages > 1 ? `
    <div class="dm-monster-pagination">
      <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_monsterPage === 0 ? 'disabled' : ''}
        onclick="window.dmPanel.monsterPage(${_monsterPage - 1})">←</button>
      <span class="dm-monster-page-info">${_monsterPage + 1} / ${totalPages}</span>
      <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_monsterPage >= totalPages - 1 ? 'disabled' : ''}
        onclick="window.dmPanel.monsterPage(${_monsterPage + 1})">→</button>
    </div>` : '';

  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-feature-row">
        <select class="dm-select dm-select-sm" style="flex:1" onchange="window.dmPanel.monsterFilterChapter(this.value)">
          <option value="">Alle akten</option>
          ${usedKeys.map(k => `<option value="${esc(k)}"${_monsterChapterFilter === k ? ' selected' : ''}>${esc(_hkLabel(k))}</option>`).join('')}
        </select>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.monsterNew()" title="Nieuw monster">+</button>
      </div>
      ${listHtml}
      ${paginationHtml}
    </div>
  `;
};

// Zet de velden van een afgeleide regel op alleen-lezen. Bewust ná het
// tekenen en over het hele blok heen: het statblok-formulier wordt elders
// opgebouwd, en een tweede lijst met veld-id's zou meteen gaan afwijken.
function _monsterEditorVergrendel(el) {
  el.querySelectorAll('input, textarea, select').forEach(f => {
    if (f.id === 'dm-mon-roddel') return;                 // de roddel hoort hier wél
    if (f.type === 'checkbox' || f.tagName === 'SELECT') f.disabled = true;
    else f.readOnly = true;
    f.title = 'Komt van het kaartje — pas het daar aan';
    f.classList.add('dm-veld-vast');
  });
  el.querySelectorAll('.dm-mon-upload-row button, .dm-sb-add, .script-icon-btn--del').forEach(b => b.remove());
}

// ── Gedaantes: waaruit kiest wie hem oproept? ──────────────────────────────
// **Waarom dit veld in de monster-editor staat.** Een metgezel heeft in
// `bronnen/metgezellen.json` een rij gedaantes — bij een Familiar zijn dat
// wezens (Bat, Cat), bij een spirit varianten van zijn eigen statblok (Air,
// Land, Water). Die lijst wordt het keuzelijstje *Gedaante* in het
// oproepvenster. Bij de spirits was hij leeg, en dus kreeg de speler geen
// keuze bij een spreuk die er wél een vraagt.
//
// Het veld hoort hier omdat dít de plek is waar de DM een spirit beschrijft:
// zijn eigen statblok noemt de gedaantes al in zijn tekst ("(Air Only)"). Het
// staat er alleen bij een wezen dat een metgezel ook echt noemt — een veld dat
// bij een Wolf niets kan doen is erger dan geen veld.
//
// Opslag is **niet** het statblok maar de naslagkaart
// (`meta.naslagkaarten['metgezel:<bronnaam>'].vormen`), want dat is de plek die
// het oproepvenster leest en die de overschrijving van de bron al bijhoudt —
// één plek, twee kanten. Leeg laten betekent: hou wat het boek zegt; daarom
// staat de bronwaarde als placeholder en niet als ingevulde waarde.
let _oproepBron = null;

async function _oproepBronLaden() {
  if (_oproepBron) return _oproepBron;
  try {
    const d = await api.get('/bron/metgezellen');
    _oproepBron = Array.isArray(d?.metgezellen) ? d.metgezellen : [];
  } catch { _oproepBron = []; }
  return _oproepBron;
}

// Welke metgezel heet zo? Op de bronnaam, want dat is de sleutel van zijn
// naslagkaart — en ook op de naam die deze campagne hem gaf, zodat een
// hernoemd wezen zijn eigen kaartje terugvindt.
function _metgezelBijNaam(naam) {
  const sl = String(naam || '').trim().toLowerCase();
  if (!sl || !_oproepBron) return null;
  const bak = window.app?.state?.meta?.naslagkaarten || {};
  return _oproepBron.find(c => String(c.naam).toLowerCase() === sl
    || String(bak[`metgezel:${c.naam}`]?.eigenNaam || '').toLowerCase() === sl) || null;
}


function _renderMonsterEditor(el) {
  // Open je de editor vanuit het Bestiarium-tabblad, dan zijn twee velden daar
  // een raadsel. "Toon in Bestiarium" beantwoordt zichzelf — je staat erin — en
  // een **akte** hoort er sowieso niet op: waar iets in het verhaal thuishoort
  // staat aan de aktekant, niet op het ding zelf (zie "Kaartjes zijn agnostisch"
  // in CLAUDE.md). In de Meesterkamer blijven ze staan zolang de aktefilter in
  // de monsterlijst erop leunt.
  const _inBestiariumTab = !!_monsterEditorHost;
  const isNew  = _editingMonsterIsNew;
  const stored = _monsters.find(m => m.id === _editingMonsterId) || {};
  // Een regel met een `entityId` is **afgeleid** van een personagekaartje:
  // `_syncMonsterVanKaartje` op de server schrijft naam, HP, initiative,
  // statblok, beeld en beschrijving bij elke opslagbeurt van dat kaartje
  // opnieuw — en zet `inBestiarium` hard op false. Hier bewerken kon dus wel,
  // maar hield niets: bij de eerstvolgende wijziging aan het kaartje (of een
  // tier-wissel) was het weg. Daarom laat de editor die velden nu zien zoals ze
  // zijn, met de weg naar de plek waar je ze wél verandert.
  const vanKaartje = !!stored.entityId;
  const m = {
    id:         _editingMonsterId,
    name:       stored.name        || '',

    maxHp:      stored.maxHp       ?? 10,
    initiative: stored.initiative  ?? 10,
    imageId:    _editingMonsterImageId,
    imgFocus:   _editingMonsterFocus,
    statblock:  stored.statblock   || null,
    inBestiarium: stored.inBestiarium !== false,
    description: stored.description || '',
    roddel: stored.roddel || '',
  };

  el.innerHTML = `
    <div class="dm-feature-section">
      ${vanKaartje ? `
      <div class="dm-mon-afgeleid">
        <div class="dm-section-label">${icon('link')} Dit statblok hoort bij een kaartje</div>
        <p class="dm-hint" style="margin:0 0 8px">
          Naam, HP, initiative, het statblok, het beeld en de beschrijving komen van het
          personagekaartje en worden daar bijgehouden — wat je hier wijzigt, wordt
          overschreven zodra dat kaartje wordt opgeslagen. De <strong>roddel</strong> hoort wél hier.
        </p>
        <button class="dm-btn dm-btn-sm dm-btn-ghost"
          onclick="window._openDetail('personages','${escArg(stored.entityId || '')}')"
          title="Het kaartje openen om het statblok aan te passen">${icon('arrow-up-right')} Open het kaartje</button>
      </div>` : ''}
      <details class="dm-srd-import-panel" id="dm-srd-panel"${vanKaartje ? ' hidden' : ''}>
        <summary class="dm-srd-summary" onclick="setTimeout(()=>window.dmPanel.srdSearch(),0)">${icon('search')} Standaard statblok (SRD 5.2)</summary>
        <div class="dm-srd-search-row">
          <input id="dm-srd-q" class="dm-input dm-input-sm" placeholder="Guard, Pirate, Commoner…"
            oninput="window.dmPanel.srdSearch()"
            onkeydown="if(event.key==='Enter'){event.preventDefault();window.dmPanel.srdSearch();}">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.srdSearch()" title="Zoeken">${icon('search')}</button>
        </div>
        <div id="dm-srd-results" class="dm-srd-results"></div>
      </details>
      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input id="dm-mon-name" class="dm-input" value="${esc(m.name)}" placeholder="Monsternaam…">
      </div>
      ${_inBestiariumTab || vanKaartje ? '' : `
      <div class="dm-form-row">
        <label class="dm-form-checkbox" title="Verschijnt dit wezen als kaart in het Bestiarium? Zet uit voor personages/NPC's die je alleen voor de strijd toevoegt.">
          <input type="checkbox" id="dm-mon-inbest"${m.inBestiarium ? ' checked' : ''}>
          <span>Toon in Bestiarium</span>
        </label>
      </div>`}
      ${vanKaartje ? `<p class="dm-hint" style="margin:-4px 0 8px">Hij staat niet in het Bestiarium: dat gaat over wezens, en deze hoort bij zijn eigen kaartje onder Personages. Twee archieftabbladen voor dezelfde persoon leest als twee personen.</p>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label">Beschrijving</label>
        <textarea id="dm-mon-desc" class="dm-input dm-sb-textarea" rows="3"
          placeholder="Korte beschrijving">${esc(m.description || '')}</textarea>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Roddel</label>
        <textarea id="dm-mon-roddel" class="dm-input dm-sb-textarea" rows="2"
          placeholder="Wat erover verteld wordt">${esc(m.roddel || '')}</textarea>
      </div>
      <div class="dm-feature-row">
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Max HP</label>
          <input id="dm-mon-hp" class="dm-input dm-input-sm" type="number" value="${m.maxHp}" min="1">
        </div>
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Initiative</label>
          <input id="dm-mon-init" class="dm-input dm-input-sm" type="number" value="${m.initiative}">
        </div>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Portret</label>
        <div class="dm-upload-row">${_monsterImgRowHtml(m.imageId, m.imgFocus)}</div>
      </div>
      ${_statblockEditorHtml(m.statblock)}
      <!-- **De gedaantelijst is eruit.** Hier stond "Gedaantes bij het
           oproepen": de keuzelijst die een speler kreeg als dit wezen door een
           spreuk of feature werd opgeroepen, met de lijst uit
           bronnen/metgezellen.json als voorbeeld. Dat was een tweede plek
           waar stond wát er opgeroepen kan worden, náást het kaartje zelf — en
           sinds een kaartje zijn eigen *Roept op*-benefit draagt is één wezen
           per kaartje het hele verhaal. Wat het boek aan gedaantes kent blijft
           gewoon werken; alleen het overschrijven hier is weg.
           (Geen backticks in commentaar hierbinnen: template literal.) -->
      <!-- **Rechts, en mét een prullenbak.** Deze rij stond links en had geen
           verwijderknop, terwijl elke andere editor in de app rechts uitlijnt
           met Verwijderen · Annuleren · Opslaan. Zo werd het ook gemeld. -->
      <div class="dm-feature-row" style="margin-top:4px;justify-content:flex-end">
        ${_editingMonsterIsNew ? '' : `<button class="dm-btn dm-btn-danger"
          onclick="window.dmPanel.monsterDelete('${escArg(m.id)}')" title="Dit wezen verwijderen">${icon('trash')} Verwijderen</button>`}
        <button class="dm-btn dm-btn-ghost"   onclick="window.dmPanel.monsterCancel()" title="Sluiten zonder te bewaren">${icon('x')} Annuleren</button>
        <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.monsterSave()" title="Dit wezen bewaren">${icon('save')} Opslaan</button>
      </div>
    </div>
  `;
  if (vanKaartje) _monsterEditorVergrendel(el);
  // De metgezellenlijst laadt lui; het vak staat er al, dus hij vult zichzelf
  // zodra hij binnen is. Hertekenen zou de helft van het formulier kosten.
  _monsterFocusHaak();
};

function _monsterNew() {
  _editingMonsterId        = 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
  _editingMonsterIsNew     = true;
  _editingMonsterImageId   = null;
  _editingMonsterFocus     = '';
  _renderMonsters();
};

// De monster-editor als venster, zodat je vanuit het Bestiarium een wezen kunt
// maken of bijschaven zonder eerst naar de Meesterkamer te lopen. `id` leeg =
// een nieuw wezen.
async function _monsterModal(id = null) {
  if (!_monsters.length) {
    try { _monsters = ((await api.listMonsters()).monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl')); } catch {}
  }
  if (id) {
    const m = _monsters.find(x => x.id === id);
    if (!m) return;
    _editingMonsterId = id; _editingMonsterIsNew = false;
    _editingMonsterImageId = m.imageId || null; _editingMonsterFocus = m.imgFocus || '';
  } else {
    _editingMonsterId = 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    _editingMonsterIsNew = true; _editingMonsterImageId = null; _editingMonsterFocus = '';
  }
  window.app.openModal(id ? 'Wezen bewerken' : 'Nieuw wezen', '',
    `<div id="mon-editor-host" class="mon-editor-host"></div>`);
  _monsterEditorHost = document.getElementById('mon-editor-host');
  if (_monsterEditorHost) _renderMonsterEditor(_monsterEditorHost);
}

// Opslaan of annuleren zet _editingMonsterId op null; dan is het venster klaar.
function _monsterModalKlaar() {
  _monsterEditorHost = null;
  try { window.app.closeModal(); } catch {}
  try { window.bestiarium?.refresh?.(); } catch {}
}

function _monsterEdit(id) {
  const m = _monsters.find(x => x.id === id);
  if (!m) return;
  _editingMonsterId        = id;
  _editingMonsterIsNew     = false;
  _editingMonsterImageId   = m.imageId   || null;
  _editingMonsterFocus     = m.imgFocus  || '';
  _renderMonsters();
};

function _monsterFilterChapter(chapter) {
  _monsterChapterFilter = chapter;
  _monsterPage = 0;
  _renderMonsters();
};

function _monsterPage_set(page) {
  _monsterPage = page;
  _renderMonsters();
};

function _monsterCancel() {
  _editingMonsterId = null;
  _editingMonsterIsNew = false;
  _renderMonsters();
};

// Zoeken in de **meegeleverde** SRD 5.2 (bronnen/srd-monsters.json), niet meer
// live bij dnd5eapi.co. Twee redenen: dat was een externe host in het pad van
// een DM die om zeven uur 's avonds een wachtpost nodig heeft, en het was de
// SRD van 2014. Zoeken is nu ook meteen klaar, dus het mag per toetsaanslag.
async function _srdSearch() {
  const q = (document.getElementById('dm-srd-q')?.value || '').trim().toLowerCase();
  const resultsEl = document.getElementById('dm-srd-results');
  if (!resultsEl) return;
  const lijst = await window._statblokPresets();
  if (!q) {
    // Zonder zoekterm: de generieke NPC's, want dat is waar je meestal voor komt.
    const npcs = lijst.filter(m => m.npc);
    resultsEl.innerHTML = `<div class="dm-hint">Veelgebruikte NPC's — of typ een naam.</div>`
      + npcs.map(_srdKnop).join('');
    return;
  }
  const treffers = lijst.filter(m => m.name.toLowerCase().includes(q)).slice(0, 30);
  resultsEl.innerHTML = treffers.length
    ? treffers.map(_srdKnop).join('')
    : '<div class="dm-hint">Niets gevonden in de SRD 5.2.</div>';
};

const _srdKnop = (m) => `<button class="dm-srd-result-btn" onclick="window.dmPanel.srdImport('${escArg(m.key)}')">${esc(m.name)} <span class="dm-srd-cr">CR ${esc(m.cr)}</span></button>`;

async function _srdImport(key) {
  const resultsEl = document.getElementById('dm-srd-results');
  try {
    const m = (await window._statblokPresets()).find(x => x.key === key);
    if (!m) throw new Error('Niet gevonden in de meegeleverde SRD-lijst');
    const nameEl = document.getElementById('dm-mon-name');
    const hpEl   = document.getElementById('dm-mon-hp');
    const initEl = document.getElementById('dm-mon-init');
    if (nameEl) nameEl.value = m.name;
    if (hpEl)   hpEl.value   = m.maxHp;
    if (initEl) initEl.value = m.initiative;
    const sbPanel = document.querySelector('.dm-sb-editor');
    if (sbPanel) sbPanel.open = true;
    const sb = m.statblock || {};
    const v = (k, val) => { const el = document.getElementById('dm-mon-sb-' + k); if (el) el.value = val ?? ''; };
    v('size',                  sb.size);
    // **Het formulier heet `creatureType`, de bron heet `type`.** Hier stond
    // `v('type', …)`, en dat veld bestaat niet: élk monster dat uit de SRD
    // werd overgenomen kwam binnen **zonder creature type**. Niemand merkte
    // het — tot de deur Familiars erop ging filteren en een net overgenomen
    // Hawk niet als eigen beest terugkwam. Dezelfde vertaling als in
    // `_readStatblockFromForm`, en die staat daar met dezelfde reden erbij.
    v('creatureType',          sb.type);
    v('alignment',             sb.alignment);
    // Deze twee staan bij alle 331 wezens in de bron en werden niet
    // overgenomen; dan moest de DM ze overtikken uit een blok dat hij juist
    // niet hoefde over te tikken.
    v('initiative',            sb.initiative);
    v('profBonus',             sb.profBonus);
    v('ac',                    sb.ac);
    v('hp',                    sb.hp);
    v('speed',                 sb.speed);
    v('str',                   sb.str);
    v('dex',                   sb.dex);
    v('con',                   sb.con);
    v('int',                   sb.int);
    v('wis',                   sb.wis);
    v('cha',                   sb.cha);
    v('savingThrows',          sb.savingThrows);
    v('skills',                sb.skills);
    v('damageVulnerabilities', sb.damageVulnerabilities);
    v('damageResistances',     sb.damageResistances);
    v('damageImmunities',      sb.damageImmunities);
    v('conditionImmunities',   sb.conditionImmunities);
    v('senses',                sb.senses);
    v('languages',             sb.languages);
    v('cr',                    sb.cr);
    v('alignment',             sb.alignment);
    const xpEl = document.getElementById('dm-mon-sb-xp');
    if (xpEl) xpEl.value = sb.xp || '';
    v('traits',           sb.traits);
    v('actions',          sb.actions);
    v('reactions',        sb.reactions);
    v('legendaryActions', sb.legendaryActions);
    // De roddel hangt aan het monster, niet aan het statblok — en hij staat
    // niet in elke SRD-regel: 131 wezens (bijna allemaal gewone dieren en
    // struikrovers) hebben niets wat een magizoöloog kan onthullen. Een leeg
    // veld overschrijft niet wat de DM er zelf al in had staan.
    const roddelEl = document.getElementById('dm-mon-roddel');
    if (roddelEl && m.roddel && !roddelEl.value.trim()) roddelEl.value = m.roddel;
    document.querySelectorAll('.dm-sb-score-col').forEach(col => {
      const input = col.querySelector('input');
      const modEl = col.querySelector('.dm-sb-mod');
      if (input && modEl) {
        const score = parseInt(input.value) || 10;
        const mod = Math.floor((score - 10) / 2);
        modEl.textContent = (mod >= 0 ? '+' : '') + mod;
      }
    });
    if (resultsEl) resultsEl.innerHTML = `<div class="dm-hint" style="color:#4a7">✓ ${esc(m.name)} geïmporteerd</div>`;
    const panel = document.getElementById('dm-srd-panel');
    if (panel) panel.open = false;
  } catch (err) {
    if (resultsEl) resultsEl.innerHTML = `<div class="dm-hint" style="color:#c44">Fout: ${esc(err.message)}</div>`;
  }
};

async function _monsterSave() {
  const name    = document.getElementById('dm-mon-name')?.value.trim();
  // `chapter` bestaat niet meer op een monster: waar een wezen in het verhaal
  // opduikt staat aan de aktekant (meta.hoofdstukken[key].monsters). Wat er nog
  // in oude data staat laten we met rust; het wordt niet meer getoond of gezet.
  const stored = _monsters.find(x => x.id === _editingMonsterId) || {};
  const maxHp   = parseInt(document.getElementById('dm-mon-hp')?.value)   || 10;
  const init    = parseInt(document.getElementById('dm-mon-init')?.value) || 10;
  if (!name) { alert('Voer een naam in.'); return; }
  const statblock = _readStatblockFromForm();
  const inbestEl = document.getElementById('dm-mon-inbest');
  const inBestiarium = inbestEl ? inbestEl.checked
    : (_editingMonsterIsNew ? true : stored.inBestiarium !== false);
  const description = document.getElementById('dm-mon-desc')?.value?.trim() || '';
  const roddel = document.getElementById('dm-mon-roddel')?.value?.trim() || '';
  // Een afgeleide regel (van een kaartje) bewaart alleen wat de sync met rust
  // laat. De rest meesturen zou een wijziging opleveren die bij de volgende
  // opslagbeurt van dat kaartje stilzwijgend verdwijnt — en dat is erger dan
  // hem meteen niet aannemen. PUT /monsters/:id voegt samen, dus wat we niet
  // meesturen blijft staan.
  const payload = stored.entityId
    ? { roddel }
    : { name, maxHp, initiative: init, imageId: _editingMonsterImageId, imgFocus: _editingMonsterFocus,
        statblock, inBestiarium, description, roddel };
  try {
    if (_editingMonsterIsNew) {
      const created = await api.createMonster({ id: _editingMonsterId, ...payload });
      _monsters.push(created);
    } else {
      const updated = await api.updateMonster(_editingMonsterId, payload);
      const idx = _monsters.findIndex(m => m.id === _editingMonsterId);
      if (idx !== -1) _monsters[idx] = updated;
    }
    _editingMonsterId = null;
    _editingMonsterIsNew = false;
    _renderMonsters();
  } catch (e) { alert('Opslaan mislukt: ' + e.message); }
};

async function _monsterDelete(id) {
  const m = _monsters.find(x => x.id === id);
  if (!m) return;
  if (!confirm(`Delete "${m.name}"?`)) return;
  try {
    // De server ruimt imageId/backdropId guarded op (alleen als nergens meer
    // gebruikt) — geen losse, ongeguarde client-delete meer.
    await api.deleteMonster(id);
    _monsters = _monsters.filter(x => x.id !== id);
    _renderMonsters();
  } catch (e) { alert('Verwijderen mislukt: ' + e.message); }
};

// Markup voor de portret-rij (gedeeld door editor + redraw). Kies/upload via de
// mediabibliotheek; geen losse <input type=file> meer.
//
// **Met de gedeelde focuskiezer** (`window._fpBlokHtml`, zie render-campagne.js).
// Een wezen was de laatste plek die een plaat aannam zonder te vragen wát er in
// beeld moest blijven, terwijl de tegel in het bestiarium 3/4 is en bijsnijdt
// en het portret op een tekstblad een rondje van 26 px. De twee previews zijn
// dus precies die twee uitsnedes.
function _monsterImgRowHtml(fileId, focus = '') {
  return `
    ${fileId
      ? `<img class="dm-mon-preview" src="${api.fileUrl(fileId)}" alt=""${focus ? ` style="object-position:${esc(focus)}"` : ''}>`
      : `<div class="dm-mon-preview dm-mon-preview-empty">${icon('skull')}</div>`}
    <button type="button" class="dm-btn dm-btn-sm" onclick="window.dmPanel.monsterPickImage()" title="Kies of upload afbeelding">${icon('image')}</button>
    ${fileId ? `<button class="dm-btn dm-btn-sm dm-btn-danger-sm" onclick="window.dmPanel.monsterRemoveImage('image')" title="Verwijderen">${icon('x')}</button>` : ''}
    ${fileId ? `<div class="dm-mon-focus">${window._fpBlokHtml?.({
      src: api.fileUrl(fileId), value: focus || '50% 50%',
      previews: [{ cls: 'fp-prev--tegel', label: 'Tegel' }, { cls: 'fp-prev--rond', label: 'Portret' }],
    }) || ''}</div>` : ''}
  `;
}

// Dit blok leeft niet in een formulier dat je met één knop bewaart: de plaat
// wordt bij het kiezen al opgeslagen, dus hoort het focuspunt dat ook te doen —
// anders bewaart de ene helft van dezelfde handeling zich en de andere niet.
// Zelfde haak als het spreukdetail gebruikt. Bij een nieuw wezen staat er nog
// niets op de server; dan reist de waarde mee in de opslagknop.
function _monsterFocusHaak() {
  window._fpOnChange = (waarde) => {
    _editingMonsterFocus = waarde;
    if (_editingMonsterIsNew || !_editingMonsterId) return;
    clearTimeout(_monsterFocusTimer);
    _monsterFocusTimer = setTimeout(async () => {
      try {
        const updated = await api.updateMonster(_editingMonsterId, { imgFocus: waarde });
        const idx = _monsters.findIndex(m => m.id === _editingMonsterId);
        if (idx !== -1) _monsters[idx] = updated;
      } catch (_) {}
    }, 350);
  };
}

function _monsterPickImage() {
  const m = _monsters.find(x => x.id === _editingMonsterId);
  window.mediaPicker.open({
    type: 'afbeelding',
    suggestedName: ((m?.name || '').trim().toLowerCase().replace(/\s+/g, '-') || 'monster') + '-monster',
    onSelect: (fileId) => _monsterSetImage(fileId),
  });
}

async function _monsterSetImage(fileId) {
  _editingMonsterImageId = fileId;
  // Een punt in de vórige plaat zegt niets over deze; het reist dus niet mee.
  _editingMonsterFocus = '';
  // Bestaand monster: meteen opslaan
  if (!_editingMonsterIsNew) {
    try {
      const updated = await api.updateMonster(_editingMonsterId, { imageId: fileId, imgFocus: '' });
      const idx = _monsters.findIndex(m => m.id === _editingMonsterId);
      if (idx !== -1) _monsters[idx] = updated;
    } catch (e) { alert('Opslaan mislukt: ' + e.message); }
  }
  _redrawMonsterImageRow(fileId);
}

async function _monsterRemoveImage() {
  // Alleen de verwijzing wissen — het bestand kan elders hergebruikt zijn en
  // blijft in de bibliotheek staan (verwijderen kan via de Media-tab, met guard).
  _editingMonsterImageId = null;
  _editingMonsterFocus = '';
  if (!_editingMonsterIsNew) {
    try {
      const updated = await api.updateMonster(_editingMonsterId, { imageId: null, imgFocus: '' });
      const idx = _monsters.findIndex(m => m.id === _editingMonsterId);
      if (idx !== -1) _monsters[idx] = updated;
    } catch (_) {}
  }
  _redrawMonsterImageRow(null);
};

function _redrawMonsterImageRow(fileId) {
  const row = document.querySelector('.dm-upload-row');
  if (!row) return;
  row.innerHTML = _monsterImgRowHtml(fileId, _editingMonsterFocus);
  // De kiezer is net opnieuw getekend; zonder deze regel staat er een kruisje
  // dat je kunt verslepen en bewaart niemand de uitkomst.
  _monsterFocusHaak();
};

async function _monsterAddToCombat(id) {
  const m = _monsters.find(x => x.id === id);
  if (!m) return;
  try {
    await api.addCombatant({
      name:       m.name,
      type:       'monster',
      initiative: m.initiative,
      hp:         m.maxHp,
      maxHp:      m.maxHp,
      imageId:    m.imageId    || null,
      presetId:   m.id,
    });
    _switchTab('gevecht');
  } catch (e) { alert('Toevoegen aan gevecht mislukt: ' + e.message); }
};

// ── Encounters ──────────────────────────────────────────────────────────────

let _encounters         = [];
let _encLadenVoorTitel  = false;   // eenmalige lazy load voor de overlay-titel
let _encLoaded          = false;
let _editingEncId       = null;   // null = list, 'new' = new, string = edit existing
let _encIsNew           = false;
let _encMonsterRows     = [];     // [{monsterId,name,count,initiative,hp}]
let _encLoot            = { goud: { fl: 0, kn: 0, cl: 0 }, items: [] };  // oude vorm, blijft gelezen
let _encLootId          = null;   // id van de gekoppelde vondst (loot.json)
let _encLootOud         = false;  // heeft dit gevecht nog buit van de oude soort?
let _encLair           = [];     // Lair Actions: regels met een preset (lib/omgeving.js)
let _encOvergang        = '';     // hoe het tafelscherm het gevecht inluidt ('' = willekeurig)

// **Een lair leest in vier vormen.** `_lairUit()` op de server neemt `{regels}`,
// een kale array én een platte string met een regel per nieuwe regel — die
// laatste twee zijn de vorm van vóór de presets. Deze editor keek alleen naar
// `regels`: bij zo'n encounter toonde hij nul regels terwijl het gevecht er wél
// twee afvuurde, en de eerste opslagbeurt wiste ze stil. Eén veld hoort niet
// twee lezers te hebben die het anders lezen.
const _lairBron = (v) => Array.isArray(v?.regels) ? v.regels
  : Array.isArray(v) ? v
  : typeof v === 'string' ? v.split('\n')
  : [];
let _omgCat             = null;   // de catalogus met omgevingseffecten, één keer opgehaald
const _ENC_OVERGANGEN = [
  ['', 'Willekeurig'], ['spiraal', 'Spiraal'], ['balken', 'Balken'], ['cirkel', 'Cirkel'],
  ['scherven', 'Scherven'], ['vegen', 'Veeg'], ['geen', 'Geen overgang'],
];
let _encLootLijst       = [];     // vondsten, voor de kiezer in de editor
let _encBackdropId      = null;
let _encCanvasPreset    = null;   // id van het gekozen canvas-kleurpreset
let _encName            = '';     // formulier-state: bewaart naam tussen re-renders
let _encAkteId          = '';     // formulier-state: bewaart akte-keuze tussen re-renders
let _encVoorwerpen      = [];     // voorwerp-entities voor de loot-kaartje-koppeling

// Canvas-kleurpresets: [r,g,b] voor spelerskant en monsterkant
// Opacities zijn hardcoded in combat-canvas.js (max 0.16) — hetzelfde voor alle presets,
// zodat tekst en HP-bars altijd leesbaar blijven.
const CANVAS_PRESETS = [
  { id: 'default', iconName: 'swords',    label: 'Standaard', player: [ 50,  90, 180], monster: [160,  40,  30] },
  { id: 'forest',  iconName: 'tree-pine', label: 'Bos',        player: [ 30, 110,  50], monster: [ 90,  55,  20] },
  { id: 'city',    iconName: 'building',  label: 'Stad',       player: [ 70,  80, 110], monster: [ 90,  70,  60] },
  { id: 'sea',     iconName: 'globe',     label: 'Zee',        player: [ 20,  70, 170], monster: [ 30, 100, 110] },
  { id: 'cave',    iconName: 'mountain',  label: 'Grot',       player: [ 80,  50, 120], monster: [ 90,  50,  30] },
  { id: 'desert',  iconName: 'map',       label: 'Woestijn',   player: [170, 130,  40], monster: [150,  70,  20] },
  { id: 'snow',    iconName: 'sparkles',  label: 'Sneeuw',     player: [ 90, 150, 200], monster: [ 60,  70, 110] },
  { id: 'fire',    iconName: 'zap',       label: 'Vuur',       player: [200,  90,  20], monster: [160,  15,  15] },
  { id: 'crypt',   iconName: 'skull',     label: 'Crypte',     player: [ 70,  50,  90], monster: [100,  80,  50] },
  { id: 'moeras',  iconName: 'sprout',    label: 'Moeras',     player: [ 60, 110,  70], monster: [ 90, 100,  40] },
  { id: 'storm',   iconName: 'wind',      label: 'Storm',      player: [ 60,  90, 130], monster: [ 70,  60,  90] },
  { id: 'nacht',   iconName: 'moon',      label: 'Nacht',      player: [ 50,  60, 120], monster: [ 90,  40,  90] },
  { id: 'heilig',  iconName: 'church',    label: 'Gewijde grond', player: [200, 180, 110], monster: [120,  60, 120] },
];

// ── Eén lijst met statblokken, voor alle drie de plekken waar je er een kiest ──
//
// Gevecht (deelnemer toevoegen), Encounters (monsterrijen) en het Bestiarium
// putten uit dezelfde bak: `monsters.json`. Daar staan zowel de eigen wezens
// als de regels die van een personagekaartje zijn afgeleid (`entityId`), want
// `_syncMonsterVanKaartje` zet die er server-side bij. Eén helper dus, met per
// regel dezelfde toelichting — anders zegt dezelfde naam op twee schermen iets
// anders.
// De SRD 5.2-statblokken, één keer opgehaald. Een verse campagne heeft een lege
// monsterbibliotheek, en dan vond deze kiezer niets: de DM moest eerst naar
// Monsters, de uitklapper openen, zoeken, klikken en opslaan — per wezen — en
// daarna terug naar zijn gevecht. Nu staan ze er gewoon tussen, en een keuze
// haalt hem meteen binnen (`_encRowNameChange`).
let _srdVoorEnc = null;
function _srdVoorEncLaden() {
  if (_srdVoorEnc) return;
  _srdVoorEnc = [];
  window._statblokPresets?.().then(l => {
    _srdVoorEnc = l || [];
    const dl = document.getElementById('dm-enc-monsters-dl');
    if (dl) dl.innerHTML = _statblokOptiesHtml();
  }).catch(() => {});
}

function _statblokOptiesHtml() {
  _srdVoorEncLaden();
  const eigen = _monsters.map(m => {
    const kaart = m.entityId ? _setupPersonages.find(e => e.id === m.entityId) : null;
    const merk = m.entityId
      ? `van kaartje${kaart?.data?.kant ? ' · ' + esc(kaart.data.kant) : ''}${m.maxHp ? ' · HP ' + m.maxHp : ''}`
      : `bibliotheek${m.maxHp ? ' · HP ' + m.maxHp : ''}`;
    return `<option value="${esc(m.name)}">${merk}</option>`;
  });
  // Wat de campagne al heeft wint: dezelfde naam twee keer is één keer te veel.
  const al = new Set(_monsters.map(m => (m.name || '').toLowerCase()));
  const srd = (_srdVoorEnc || []).filter(m => !al.has((m.name || '').toLowerCase()))
    .map(m => `<option value="${esc(m.name)}">SRD 5.2 · CR ${esc(m.cr)}</option>`);
  return [...eigen, ...srd].join('');
}

async function _loadEncounters() {
  try {
    _encounters = await api.listEncounters();
    _encLoaded = true;
  } catch (e) {
    _encounters = [];
  }
};

async function _renderEncounters() {
  const el = document.getElementById('dm-encounters-content');
  if (!el) return;
  if (!_encLoaded) {
    el.innerHTML = window._overgang.skelet.regels(4);
    await _loadEncounters();
  }
  // Also ensure monsters are loaded for the picker
  if (_monsters.length === 0) {
    try { const d = await api.listMonsters(); _monsters = (d.monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl')); } catch (_) {}
  }
  // Voorwerpen voor de loot-kaartje-koppeling
  if (_encVoorwerpen.length === 0) {
    try { _encVoorwerpen = (await api.listEntities('voorwerpen')).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl')); } catch (_) {}
  }
  // De lijst staat altijd in het tabblad; de editor leeft in een eigen venster.
  _renderEncounterList(el);
  if (_editingEncId !== null && _encVensterBak()) _renderEncounterEditor();
};

const ENC_PAGE_SIZE = 5;

function _encCard(enc) {
  const akte = enc.akteId ? `<span class="dm-enc-akte">${esc(_hkLabel(enc.akteId))}</span>` : '';
  const monCount = (enc.monsters || []).reduce((s, r) => s + (r.count || 1), 0);
  // Geen backdrop-miniatuur meer (die is vervallen); het kaartje draagt in
  // plaats daarvan de kleuren van zijn canvas-thema — dezelfde twee kleuren die
  // straks onder het gevecht liggen, zodat je in de lijst al ziet welke sfeer
  // eraan hangt. Laag genoeg om de tekst erop leesbaar te houden.
  const _preset = CANVAS_PRESETS.find(p => p.id === (enc.canvasPreset || 'default')) || CANVAS_PRESETS[0];
  const [pr, pg, pb] = _preset.player;
  const [mr, mg, mb] = _preset.monster;
  const _wash = `linear-gradient(135deg, rgba(${pr},${pg},${pb},0.16) 0%, rgba(${mr},${mg},${mb},0.16) 100%)`;
  const themaVlag = `<span class="dm-enc-thema" title="Thema: ${esc(_preset.label)}"
    style="background:linear-gradient(135deg, rgba(${pr},${pg},${pb},0.75) 0%, rgba(${mr},${mg},${mb},0.75) 100%)">${icon(_preset.iconName)}</span>`;
  return `
    <div class="dm-enc-card" style="background-image:${_wash}">
      ${themaVlag}
      <div class="dm-enc-card-info">
        <span class="dm-enc-card-name">${esc(enc.name)}</span>
        ${akte}
        <span class="dm-enc-meta">${monCount} monster${monCount !== 1 ? 's' : ''}</span>
      </div>
      <!-- In de lijst staat wat je aan tafel doet: openen om iets te wijzigen,
           of beginnen. Verwijderen zat hier ook, tussen die twee in, en dat is
           één misklik van een gevecht dat je kwijt bent. Dat staat nu in het
           venster, bij de andere instellingen. -->
      <div class="dm-enc-card-actions">
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.encEdit('${escArg(enc.id)}')" title="Bewerken">${icon('pencil')} Bewerken</button>
        <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.encStart('${escArg(enc.id)}')" title="Gevecht starten">${icon('play')} Vechten</button>
      </div>
    </div>`;
}

function _renderEncounterList(el) {
  const hk = _metaHk();
  // Aktes die daadwerkelijk in de encounters voorkomen, op akte-nummer gesorteerd.
  const usedKeys = [...new Set(_encounters.map(e => e.akteId || '').filter(Boolean))]
    .sort((a, b) => (hk[a]?.num ?? 99) - (hk[b]?.num ?? 99));

  // Filter op gekozen akte, dan sorteren op akte-nummer en daarbinnen op naam.
  const filtered = (_encChapterFilter
    ? _encounters.filter(e => (e.akteId || '') === _encChapterFilter)
    : _encounters.slice()
  ).sort((a, b) => {
    const na = hk[a.akteId]?.num ?? 99, nb = hk[b.akteId]?.num ?? 99;
    return na !== nb ? na - nb : (a.name || '').localeCompare(b.name || '', 'nl');
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ENC_PAGE_SIZE));
  if (_encPage >= totalPages) _encPage = totalPages - 1;
  if (_encPage < 0) _encPage = 0;
  const pageItems = filtered.slice(_encPage * ENC_PAGE_SIZE, (_encPage + 1) * ENC_PAGE_SIZE);

  let listHtml;
  if (_encounters.length === 0) {
    listHtml = `<p class="dm-hint">Nog geen encounters. Maak er een aan met +.</p>`;
  } else if (filtered.length === 0) {
    listHtml = `<p class="dm-hint">Geen encounters in dit hoofdstuk.</p>`;
  } else {
    listHtml = `<div class="dm-enc-list">${pageItems.map(_encCard).join('')}</div>`;
  }

  // Paginatie (← →) — net als het monster-tabblad; verschijnt pas bij >1 pagina.
  const paginationHtml = totalPages > 1 ? `
    <div class="dm-monster-pagination">
      <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_encPage === 0 ? 'disabled' : ''}
        onclick="window.dmPanel.encPage(${_encPage - 1})">←</button>
      <span class="dm-monster-page-info">${_encPage + 1} / ${totalPages}</span>
      <button class="dm-btn dm-btn-sm dm-btn-ghost" ${_encPage >= totalPages - 1 ? 'disabled' : ''}
        onclick="window.dmPanel.encPage(${_encPage + 1})">→</button>
    </div>` : '';

  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-feature-row">
        <select class="dm-select dm-select-sm" style="flex:1" onchange="window.dmPanel.encFilterChapter(this.value)">
          <option value="">Alle akten</option>
          ${usedKeys.map(k => `<option value="${esc(k)}"${_encChapterFilter === k ? ' selected' : ''}>${esc(_hkLabel(k))}</option>`).join('')}
        </select>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.encNew()" title="Nieuw encounter">+</button>
      </div>
      ${listHtml}
      ${paginationHtml}
    </div>`;
};

function _encFilterChapter(chapter) { _encChapterFilter = chapter; _encPage = 0; _renderEncounters(); }
function _encPage_set(page)         { _encPage = page; _renderEncounters(); }

// Een NPC met meerdere statblokken: welke gedaante staat er voor deze party?
// De keuze zit niet in de encounter maar op de party (`tierStand`) — anders zou
// het gevecht iets anders zeggen dan het kaartje dat de spelers zien, en dan
// heb je twee waarheden. Hier staat 'm dus wél binnen handbereik, want dit is
// het moment waarop je erover nadenkt.
// Kan deze regel überhaupt uitgerold worden? Alleen als het statblok een worp
// bevat ("65 (10d8+20)"). Van de 57 monsters hebben er 13 alleen een kaal
// getal; daar bieden we de knop niet aan in plaats van iets te beloven wat de
// app niet waar kan maken.
function _encHeeftWorp(monsterId) {
  const m = _monsters.find(x => x.id === monsterId);
  return /\d+\s*d\s*\d+/i.test(String(m?.statblock?.hp || ''));
}

// Eén regel boven de monsters: alles vast of alles uitrollen. Meestal wil je
// het voor het hele gezelschap tegelijk; per regel bijstellen kan daarna nog.
function _encHpBalkHtml() {
  const kan = _encMonsterRows.filter(r => _encHeeftWorp(r.monsterId)).length;
  if (!kan) return '';
  const aan = _encMonsterRows.filter(r => r.hpRoll).length;
  return `<div class="dm-enc-hpbalk">
    ${icon('dice')} <span>HP van deze monsters</span>
    <button type="button" class="sf-chip${aan === 0 ? ' sf-chip--active' : ''}"
      onclick="window.dmPanel.encHpAlles(false)" title="Iedereen het gemiddelde uit het statblok">Gemiddelde</button>
    <button type="button" class="sf-chip${aan === kan ? ' sf-chip--active' : ''}"
      onclick="window.dmPanel.encHpAlles(true)" title="Bij het opstellen per exemplaar rollen">Uitrollen</button>
  </div>`;
}

function _encTierRegel(r, i) {
  const m = _monsters.find(x => x.id === r.monsterId);
  if (!m?._tiers?.length) return '';
  const opts = [{ id: 'basis', label: 'Basis (het kaartje zelf)' }, ...m._tiers];
  return `<div class="dm-enc-tier-rij">
    ${icon('users')}
    <span>Deze party kent hem als</span>
    <select class="dm-select dm-select-sm" onchange="window.dmPanel.encTierChange(${i}, this.value)">
      ${opts.map(o => `<option value="${esc(o.id)}"${(m._tierActief || 'basis') === o.id ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>
  </div>`;
}

// Het gevecht bewerk je in een eigen venster, net als een factie: de lijst
// blijft de lijst, en de editor heeft de ruimte van een kaartje in plaats van
// de plek waar net nog de gevechten stonden.
function _encVensterBak() {
  return document.getElementById('modal-overlay')?.classList.contains('active')
    ? document.getElementById('m-body')
    : null;
}

function _encVensterOpen() {
  const titel = _encIsNew ? 'Nieuw gevecht' : (_encName || 'Gevecht');
  window.app.openModal(`${icon('crossed-swords', { cls: 'icon-gi' })} ${esc(titel)}`,
    'Monsters, thema, buit en akte', '<div id="dm-enc-venster"></div>', 'dm_gevecht_editor');
  _renderEncounterEditor(document.getElementById('dm-enc-venster'));
}

function _renderEncounterEditor(el) {
  // Staat het venster open, dan tekent hij daarin — ook als de aanroeper nog
  // het oude lijstelement meegeeft (de loot-lijst komt bijvoorbeeld later
  // binnen en hertekent dan).
  el = _encVensterBak()?.querySelector('#dm-enc-venster') || _encVensterBak() || el;
  if (!el) return;
  const isNew  = _encIsNew;
  const name   = _encName;
  const akteId = _encAkteId;

  // De kleur van de overkant in dit thema: de rijen krijgen hem als streep, zodat
  // de editor zichtbaar bij het gevecht hoort dat eruit komt.
  const _encPreset = CANVAS_PRESETS.find(p => p.id === (_encCanvasPreset || 'default')) || CANVAS_PRESETS[0];
  const _encKantKleur = `rgb(${_encPreset.monster.join(',')})`;

  // Monster rows — shared datalist for searchable input
  const datalistHtml = `<datalist id="dm-enc-monsters-dl">${_statblokOptiesHtml()}</datalist>`;

  const rowsHtml = _encMonsterRows.length === 0
    ? `<p class="dm-hint" style="margin:4px 0 8px">Nog geen monsters. Klik + om er een toe te voegen.</p>`
    : _encHpBalkHtml() + _encMonsterRows.map((r, i) => `
        <div class="dm-enc-monster-row" data-idx="${i}" style="--kant:${_encKantKleur}">
          <input class="dm-input dm-input-sm" type="text"
            list="dm-enc-monsters-dl"
            value="${esc(r.name || '')}"
            placeholder="Zoek een statblok…"
            style="flex:2;min-width:0"
            onchange="window._encRowNameChange(${i}, this.value)">
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Aantal</span>
            <input class="dm-input dm-input-sm" type="number" min="1" max="20" value="${r.count || 1}" style="width:46px"
              onchange="window.dmPanel.encRowChange(${i}, 'count', this.value)">
          </label>
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Initiative</span>
            <input class="dm-input dm-input-sm" type="number" value="${r.initiative ?? 10}" style="width:46px"
              onchange="window.dmPanel.encRowChange(${i}, 'initiative', this.value)">
          </label>
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Max HP</span>
            <input class="dm-input dm-input-sm" type="number" value="${r.hp ?? 10}" style="width:52px"
              onchange="window.dmPanel.encRowChange(${i}, 'hp', this.value)">
          </label>
          ${_encHeeftWorp(r.monsterId) ? `<button type="button"
            class="dm-btn dm-btn-sm dm-enc-worp ${r.hpRoll ? 'dm-btn-primary dm-enc-worp--aan' : 'dm-btn-ghost'}"
            onclick="window.dmPanel.encRowRoll(${i})"
            title="${r.hpRoll ? 'Rolt bij het opstellen — klik voor het gemiddelde' : 'Uitrollen bij het opstellen, per exemplaar'}">${icon('dice')}</button>` : ''}
          <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window.dmPanel.encRemoveRow(${i})" title="Deze regel weghalen">${icon('x')}</button>
        </div>
        ${_encTierRegel(r, i)}`).join('');

  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-feature-row">
        <span class="dm-feature-title">${isNew ? 'Nieuwe encounter' : 'Encounter bewerken'}</span>
        ${!isNew ? `<button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window.dmPanel.encDelete('${escArg(_editingEncId)}')" title="Dit gevecht verwijderen">${icon('trash')}</button>` : ''}
      </div>

      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input id="dm-enc-name" class="dm-input" value="${esc(name)}" placeholder="Naam van dit encounter…"
          oninput="window._encFieldChange('name', this.value)">
      </div>

      <div class="dm-form-row">
        <label class="dm-form-label">Akte</label>
        <select id="dm-enc-akte" class="dm-select"
          onchange="window._encFieldChange('akteId', this.value)">
          <option value="">— geen —</option>
          ${_hkOptions(akteId)}
        </select>
      </div>

      <!-- Geen backdrop meer: een foto achter het gevechtsscherm maakte de
           namen, de HP-balken en de tokens slecht leesbaar. Het canvas-thema
           doet nu het sfeerwerk — dat kleurt alleen de ondergrond en de
           deeltjes, en blijft dus onder de tekst. -->
      <div class="dm-form-row">
        <label class="dm-form-label">Thema</label>
        <div class="enc-preset-row">
          ${CANVAS_PRESETS.map(p => {
            const [pr,pg,pb] = p.player;
            const [mr,mg,mb] = p.monster;
            const bg = `linear-gradient(135deg, rgba(${pr},${pg},${pb},0.38) 0%, rgba(${mr},${mg},${mb},0.38) 100%)`;
            const active = _encCanvasPreset === p.id;
            return `<button class="enc-preset-btn${active ? ' active' : ''}"
                      style="background:${bg}"
                      title="${esc(p.label)}"
                      onclick="window.dmPanel.encSetPreset('${p.id}')">${icon(p.iconName)}</button>`;
          }).join('')}
        </div>
      </div>

      ${datalistHtml}
      <div class="dm-form-label" style="margin-bottom:4px">Monsters</div>
      <div id="dm-enc-rows">${rowsHtml}</div>
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.encAddRow()" title="Monster toevoegen" style="margin-bottom:10px">${icon('plus')} Monster</button>

      <!-- Loot is een **vondst** uit de Loot-tab, geen tweede lijstje hier. Zo
           is er één plek waar buit wordt bijgehouden (met sjablonen, relikwie-
           munten, een mimic en de koppeling aan een dungeonkamer), en kun je
           dezelfde vondst ook los onthullen. -->
      <div class="dm-form-row">
        <label class="dm-form-label">${icon('vault')} Buit</label>
        <input id="dm-enc-loot-zoek" class="dm-input" list="dm-enc-loot-dl" autocomplete="off"
          placeholder="Zoek een vondst… (leeg laten = geen buit)"
          value="${esc((_encLootLijst.find(e => e.id === _encLootId) || {}).naam || '')}"
          onchange="window.dmPanel.encLootKies(this)">
        <datalist id="dm-enc-loot-dl">${_encLootLijst.filter(e => !e.sjabloon).map(e => `<option value="${esc(e.naam || '')}"></option>`).join('')}</datalist>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.encLootNieuw()" title="Een nieuwe vondst maken in de Loot-tab">${icon('plus')} Nieuwe vondst</button>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">${icon('zap')} Overgang</label>
        <select class="dm-input" onchange="window.dmPanel.encOvergang(this.value)" title="Hoe het tafelscherm het gevecht inluidt">
          ${_ENC_OVERGANGEN.map(([v, l]) => `<option value="${v}"${(_encOvergang || '') === v ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>

      ${_encLairHtml()}

      ${_encLootOud ? `<p class="dm-hint" style="margin:0 0 10px">Dit gevecht heeft nog buit van de oude soort (los ingevuld goud en items). Die werkt gewoon, maar koppel je hier een vondst, dan telt alleen die.</p>` : ''}

      <div class="dm-form-actions">
        <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.encSave()" title="Opslaan">${icon('save')} Opslaan</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.dmPanel.encCancel()" title="Annuleren">${icon('x')} Annuleren</button>
      </div>
    </div>`;
};

function _encNew() {
  _editingEncId    = 'new';
  _encIsNew        = true;
  _encMonsterRows  = [];
  _encLoot         = { goud: { fl: 0, kn: 0, cl: 0 }, items: [] };
  _encBackdropId   = null;
  _encCanvasPreset = null;
  _encName         = '';
  _encAkteId       = '';
  _encLootId       = null;
  _encLootOud      = false;
  _encLootLijst    = [];
  _encLair         = [];
  _encOvergang     = '';
  _omgLaden();
  api.lootEvents().then(d => { _encLootLijst = d.events || d || []; _renderEncounterEditor(); }).catch(() => {});
  _encVensterOpen();
};

function _encEdit(id) {
  const enc = _encounters.find(e => e.id === id);
  if (!enc) return;
  _editingEncId    = id;
  _encIsNew        = false;
  _encMonsterRows  = (enc.monsters || []).map(r => ({ ...r }));
  _encLoot         = enc.loot ? { goud: { fl: 0, kn: 0, cl: 0, ...enc.loot.goud }, items: (enc.loot.items || []).map(i => ({ ...i })) } : { goud: { fl: 0, kn: 0, cl: 0 }, items: [] };
  _encBackdropId   = enc.backdropId || null;
  _encLootId       = enc.lootId || null;
  _encLootOud      = !enc.lootId && !!(enc.loot && ((enc.loot.items || []).length
                      || Object.values(enc.loot.goud || {}).some(v => parseInt(v) > 0)));
  _encLootLijst    = [];
  api.lootEvents().then(d => { _encLootLijst = d.events || d || []; _renderEncounterEditor(); }).catch(() => {});
  _encCanvasPreset = enc.canvasPreset || null;
  _encLair         = _lairBron(enc.lair).map(r => typeof r === 'string' ? { preset: 'eigen', tekst: r.trim() } : JSON.parse(JSON.stringify(r)))
                       .filter(r => r.preset !== 'eigen' || (r.tekst || '').trim());
  _encOvergang     = enc.overgang || '';
  _omgLaden();
  _encName         = enc.name    || '';
  _encAkteId       = enc.akteId  || '';
  _encVensterOpen();
};

// ── Lair Actions in de editor ────────────────────────────────────────────────
// Elke regel is een preset (aardbeving, stijgend water, een helende bron…) met
// een tekst en de mechaniek eronder. Een preset kiezen vult alles in; daarna
// mag elk veld anders. Wat het doet staat in het boekje (dm_gevecht_editor).
async function _omgLaden() {
  if (_omgCat) return _omgCat;
  try { _omgCat = await api.omgevingPresets(); _renderEncounterEditor(); } catch { _omgCat = null; }
  return _omgCat;
}
const _omgPreset = (id) => (_omgCat?.presets || []).find(p => p.id === id) || { id: 'eigen', label: 'Eigen', icoon: 'hexagon', soort: 'vijandig' };
const _kopie = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));

function _encLairHtml() {
  const cat = _omgCat;
  const opt = (lijst, waarde, leeg = '—') => `<option value="">${leeg}</option>` +
    lijst.map(v => `<option value="${esc(v)}"${v === waarde ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const presetOpts = (gekozen) => ['vijandig', 'gunstig'].map(soort => `
    <optgroup label="${soort === 'vijandig' ? 'Tegen de party' : 'Voor de party'}">
      ${(cat?.presets || []).filter(p => p.soort === soort).map(p =>
        `<option value="${esc(p.id)}"${p.id === gekozen ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}
    </optgroup>`).join('');
  const abs = Object.keys(cat?.abilities || {});
  const rij = (r, i) => {
    const p = _omgPreset(r.preset);
    const gunstig = (r.soort || p.soort) === 'gunstig';
    const veld = (pad, waarde, attrs = '') =>
      `<input class="dm-input dm-input-sm" value="${esc(waarde ?? '')}" ${attrs}
         oninput="window.dmPanel.encLairVeld(${i},'${pad}',this.value)">`;
    const kies = (pad, html) => `<select class="dm-input dm-input-sm" onchange="window.dmPanel.encLairVeld(${i},'${pad}',this.value)">${html}</select>`;
    const mech = gunstig ? `
        <label>Temporary HP ${veld('gunst.thp', r.gunst?.thp, 'size="6" title="Een getal of een worp"')}</label>
        <label>Genezing ${veld('gunst.heal', r.gunst?.heal, 'size="6" title="Een getal of een worp"')}</label>
        <label>Conditie ${kies('gunst.conditie', opt(cat?.conditiesGunstig || [], r.gunst?.conditie))}</label>
        ${r.gunst?.conditie === 'resistance' ? `<label>Tegen ${kies('gunst.resistance', opt(cat?.schadetypes || [], r.gunst?.resistance))}</label>` : ''}`
      : `
        <label>Saving Throw ${kies('save.ab', opt(abs, r.save?.ab))}</label>
        ${r.save ? `<label>DC ${veld('save.dc', r.save?.dc, 'type="number" min="1" max="30" style="width:56px"')}</label>` : ''}
        <label>Schade ${veld('schade.worp', r.schade?.worp, 'size="6" title="Een getal of een worp, zoals 2d6"')}</label>
        ${r.schade ? `<label>${kies('schade.type', opt(cat?.schadetypes || [], r.schade?.type))}</label>
          <label class="enc-lair-chk"><input type="checkbox" ${r.schade?.half ? 'checked' : ''}
            onchange="window.dmPanel.encLairVeld(${i},'schade.half',this.checked)"> Half bij succes</label>` : ''}
        <label>Conditie ${kies('conditie', opt(cat?.conditiesVijandig || [], r.conditie))}</label>`;
    return `
      <div class="enc-lair-regel enc-lair-regel--${gunstig ? 'gunstig' : 'vijandig'}">
        <div class="enc-lair-top">
          <span class="enc-lair-ic">${icon(p.icoon || 'hexagon')}</span>
          <select class="dm-input dm-input-sm" onchange="window.dmPanel.encLairPreset(${i},this.value)">${presetOpts(r.preset)}</select>
          <input class="dm-input dm-input-sm enc-lair-tekst" value="${esc(r.tekst || '')}" title="Wat er gebeurt — dit staat op tafel"
            oninput="window.dmPanel.encLairVeld(${i},'tekst',this.value)">
          <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-icon" onclick="window.dmPanel.encLairWeg(${i})" title="Deze Lair Action weghalen">${icon('x')}</button>
        </div>
        <div class="enc-lair-mech">
          ${mech}
          ${r.preset === 'aftellen' ? `<label>Rondes ${veld('rondes', r.rondes, 'type="number" min="1" max="10" style="width:56px"')}</label>` : ''}
        </div>
      </div>`;
  };
  return `
    <div class="dm-form-label enc-lair-kop">${icon('mountain')} Lair Actions</div>
    <div class="enc-lair-lijst">${_encLair.map(rij).join('')}</div>
    <button class="dm-btn dm-btn-sm dm-btn-ghost" style="margin-bottom:10px" onclick="window.dmPanel.encLairErbij()"
      ${cat ? '' : 'disabled'}>${icon('plus')} Lair Action</button>`;
}

function _encLairErbij() {
  const p = _omgPreset('aardbeving');
  _encLair.push(_regelVanPreset(p));
  _renderEncounterEditor();
}
function _regelVanPreset(p, tekst) {
  const r = { preset: p.id, tekst: tekst ?? p.tekst ?? '', soort: p.soort };
  if (p.soort === 'gunstig') r.gunst = _kopie(p.gunst || { thp: '', heal: '', conditie: null });
  else Object.assign(r, { save: _kopie(p.save || null), schade: _kopie(p.schade || null), conditie: p.conditie || null });
  if (p.rondes) r.rondes = p.rondes;
  return r;
}
function _encLairPreset(i, id) {
  const oud = _encLair[i]; if (!oud) return;
  const was = _omgPreset(oud.preset), p = _omgPreset(id);
  // Een tekst die je zelf schreef blijft staan; die van de vorige preset niet.
  const eigenTekst = oud.tekst && oud.tekst !== was.tekst ? oud.tekst : undefined;
  _encLair[i] = _regelVanPreset(p, eigenTekst);
  _renderEncounterEditor();
}
function _encLairVeld(i, pad, v) {
  const r = _encLair[i]; if (!r) return;
  const [a, b] = pad.split('.');
  if (!b) { r[a] = a === 'rondes' ? (parseInt(v) || 1) : v; return; }
  if (a === 'save') {
    if (b === 'ab' && !v) { r.save = null; return _renderEncounterEditor(); }
    const nieuw = !r.save;
    r.save = r.save || { ab: 'DEX', dc: 13 };
    r.save[b] = b === 'dc' ? (parseInt(v) || 10) : v;
    if (nieuw) _renderEncounterEditor();
    return;
  }
  if (a === 'schade') {
    if (b === 'worp' && !String(v).trim()) { r.schade = null; return; }
    const nieuw = !r.schade;
    r.schade = r.schade || { worp: '', type: 'bludgeoning', half: true };
    r.schade[b] = b === 'half' ? !!v : v;
    if (nieuw) _renderEncounterEditor();
    return;
  }
  if (a === 'gunst') {
    r.gunst = r.gunst || { thp: '', heal: '', conditie: null };
    r.gunst[b] = v || (b === 'conditie' || b === 'resistance' ? null : '');
    if (b === 'conditie') _renderEncounterEditor();
  }
}
function _encLairWeg(i) { _encLair.splice(i, 1); _renderEncounterEditor(); }
function _encOvergangKies(v) { _encOvergang = v || ''; }

function _encCancel() {
  _editingEncId = null;
  _encIsNew     = false;
  window.app.closeModal();
  _renderEncounterList(document.getElementById('dm-encounters-content'));
};

// Encounter-loot handlers
function _encLootGoud(veld, val) { _encLoot.goud = _encLoot.goud || {}; _encLoot.goud[veld] = parseInt(val) || 0; }
function _encLootItemAdd() { _encLoot.items = _encLoot.items || []; _encLoot.items.push({ naam: '', beschrijving: '', rariteit: '', entityId: null }); _renderEncounterEditor(); }
function _encLootItemRemove(i) { _encLoot.items.splice(i, 1); _renderEncounterEditor(); }
function _encLootItemField(i, veld, val) { if (_encLoot.items[i]) _encLoot.items[i][veld] = val; }
function _lootRarKey(r) {
  const m = { common: 'common', gewoon: 'common', uncommon: 'uncommon', ongewoon: 'uncommon', rare: 'rare', zeldzaam: 'rare', 'very rare': 'very-rare', 'zeer zeldzaam': 'very-rare', 'very-rare': 'very-rare', legendary: 'legendary', legendarisch: 'legendary' };
  return m[String(r || '').toLowerCase().trim()] || '';
}
function _encLootPick(i, naam) {
  const it = _encLoot.items[i];
  if (!it) return;
  const v = _encVoorwerpen.find(x => (x.name || '').toLowerCase() === String(naam || '').toLowerCase().trim());
  if (v) {
    it.naam = v.name;
    it.entityId = v.id;
    it.rariteit = _lootRarKey(v.data?.rariteit);
    if (!it.beschrijving) it.beschrijving = (v.data?.desc || '').replace(/[#*_>`]/g, '').trim().slice(0, 160);
  } else {
    it.naam = naam;
    it.entityId = null;
  }
  _renderEncounterEditor();
}

// Naam → id, zoals elke kiezer in de Meesterkamer. Leeg betekent: geen buit
// aan dit gevecht.
function _encLootKies(veld) {
  const naam = (veld?.value || '').trim();
  if (!naam) { _encLootId = null; return; }
  const ev = _encLootLijst.find(e => (e.naam || '').toLowerCase() === naam.toLowerCase());
  if (!ev) {
    veld.classList.add('dm-input--err');
    setTimeout(() => veld.classList.remove('dm-input--err'), 900);
    return;
  }
  _encLootId = ev.id;
  _encLootOud = false;
}

// Een vondst maak je in de Loot-tab; die is er al, met sjablonen, relikwie-
// munten en de koppeling aan een dungeonkamer. Een tweede editor hier zou
// daarvan een slap aftreksel zijn.
function _encLootNieuw() {
  _showToast(`${icon('vault')} Maak de vondst in de Loot-tab; kom daarna hier terug om hem te koppelen`);
  _switchTab('loot');
}

async function _encSave() {
  const name   = document.getElementById('dm-enc-name')?.value.trim();
  const akteId = document.getElementById('dm-enc-akte')?.value || '';
  if (!name) { alert('Geef het encounter een naam.'); return; }
  const preset       = CANVAS_PRESETS.find(p => p.id === (_encCanvasPreset || 'default')) || CANVAS_PRESETS[0];
  const canvasColors = { player: preset.player, monster: preset.monster };
  const payload = {
    name,
    akteId:       akteId || null,
    backdropId:   null,                    // vervallen: zie de opmerking in de editor
    canvasPreset: preset.id,
    canvasColors,
    monsters:     _encMonsterRows,
    lootId:       _encLootId || null,
    // De oude, losse buit blijft bewaard zolang er geen vondst gekoppeld is;
    // zo raakt een bestaand gevecht niets kwijt door één keer op te slaan.
    loot:         _encLootId ? null : _encLoot,
    lair:         { regels: _encLair.filter(r => r.preset !== 'eigen' || (r.tekst || '').trim()) },
    overgang:     _encOvergang || null,
  };
  try {
    if (_encIsNew) {
      const created = await api.createEncounter(payload);
      _encounters.push(created);
    } else {
      const updated = await api.updateEncounter(_editingEncId, payload);
      const idx = _encounters.findIndex(e => e.id === _editingEncId);
      if (idx !== -1) _encounters[idx] = updated;
    }
    _editingEncId = null;
    _encIsNew     = false;
    window.app.closeModal();
    _renderEncounterList(document.getElementById('dm-encounters-content'));
  } catch (e) { alert('Opslaan mislukt: ' + e.message); }
};

async function _encDelete(id) {
  const enc = _encounters.find(e => e.id === id);
  if (!enc) return;
  const hangt = [enc.akteId ? 'een akte' : '', enc.dungeonId ? 'een dungeonkamer' : '', enc.lootId ? 'een vondst' : '']
    .filter(Boolean).join(' en ');
  if (!confirm(`Gevecht "${enc.name}" verwijderen?${hangt ? `\n\nHet hangt aan ${hangt}; die blijft bestaan, maar verliest deze koppeling.` : ''}\n\nDit kan niet ongedaan worden gemaakt.`)) return;
  try {
    // backdropId wordt server-side guarded opgeruimd (alleen als ongebruikt).
    await api.deleteEncounter(id);
    _encounters = _encounters.filter(e => e.id !== id);
    _editingEncId = null;
    _encIsNew     = false;
    window.app.closeModal();
    _renderEncounterList(document.getElementById('dm-encounters-content'));
  } catch (e) { alert('Verwijderen mislukt: ' + e.message); }
};

async function _encStart(id) {
  if (_combat?.active) {
    if (!confirm('Er is al een actief gevecht. Dit gevecht beëindigen en de encounter starten?')) return;
  }
  // Een vers aangemaakt gevecht heeft alleen een naam. Vanuit de kamerzijbalk
  // van een dungeon is dat het normale geval — je typt "Wie wacht hier?" en
  // drukt op de plus — en dan startte hier een gevecht zonder tegenstanders,
  // zonder dat iets dat zei. Waarschuwen en niet blokkeren: een leeg gevecht
  // starten om alleen initiative te rollen is zeldzaam, maar het mag.
  // `_encounters` is de cache van de Meesterkamer, en die kent een gevecht niet
  // dat zojuist vanuit een dungeonkamer is aangemaakt — precies het geval
  // waarvoor deze controle bestaat. Dus eerst ophalen als hij er niet in staat.
  let _enc = _encounters.find(e => e.id === id);
  if (!_enc) {
    try { _encounters = await api.listEncounters(); _enc = _encounters.find(e => e.id === id); }
    catch { /* dan maar zonder controle: niet kunnen starten is erger */ }
  }
  if (_enc && !(_enc.monsters || []).length) {
    if (!confirm(`"${_enc.name}" heeft nog geen tegenstanders.\n\nToch starten? Je krijgt dan een gevecht met alleen de spelers erin.`)) return;
  }
  try {
    // Stap 1: laad de encounter als combat-deelnemers (active: false)
    const loaded = await api.startEncounter(id);
    _combat = loaded;
    _combatLoaded = true;
    // Stap 2: activeer het gevecht meteen zodat de overlay zichtbaar wordt
    const combat = await api.startCombat();
    _combat = combat;
    _switchTab('gevecht');
    _renderGevecht();
    _renderCombatOverlay(combat);
  } catch (e) { alert('Starten mislukt: ' + e.message); }
};

function _encAddRow() {
  const first = _monsters[0];
  _encMonsterRows.push({
    monsterId:  first?.id   || '',
    name:       first?.name || '',
    count:      1,
    initiative: first?.initiative ?? 10,
    hp:         first?.maxHp      ?? 10,
  });
  _renderEncounterEditor();
};

function _encRemoveRow(idx) {
  _encMonsterRows.splice(idx, 1);
  _renderEncounterEditor();
};

function _encRowMonsterChange(idx, monsterId) {
  const m = _monsters.find(x => x.id === monsterId);
  if (m) {
    _encMonsterRows[idx].monsterId  = m.id;
    _encMonsterRows[idx].name       = m.name;
    _encMonsterRows[idx].initiative = m.initiative ?? 10;
    _encMonsterRows[idx].hp         = m.maxHp      ?? 10;
  }
  // Re-render so Init/HP fields update to monster defaults
  _renderEncounterEditor();
};

// Houdt naam/akte in sync met de state-vars zodat re-renders de waarden bewaren
window._encFieldChange = function(field, value) {
  if (field === 'name')   _encName   = value;
  if (field === 'akteId') _encAkteId = value;
};

// Called when user picks/types a monster name in the datalist input
window._encRowNameChange = async function(idx, name) {
  const m = _monsters.find(x => x.name === name);
  if (m) return _encRowMonsterChange(idx, m.id);
  // Een SRD-statblok dat de campagne nog niet heeft: binnenhalen in de
  // bibliotheek — dezelfde velden als de import in de monster-editor — en de
  // regel daarna gewoon aan dat nieuwe monster hangen.
  const p = (_srdVoorEnc || []).find(x => (x.name || '').toLowerCase() === String(name).toLowerCase());
  if (!p) return;
  try {
    const nieuw = await api.createMonster({
      name: p.name, maxHp: p.maxHp, initiative: p.initiative, statblock: p.statblock || {},
      inBestiarium: true, description: '', roddel: p.roddel || '',
    });
    _monsters = ((await api.listMonsters()).monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'));
    const id = nieuw?.id || _monsters.find(x => x.name === p.name)?.id;
    if (id) _encRowMonsterChange(idx, id);
    window._showToast?.(`${p.name} staat nu in je monsterbibliotheek`);
  } catch (e) { alert('Binnenhalen mislukt: ' + e.message); }
};

function _encRowChange(idx, field, value) {
  const num = parseInt(value);
  _encMonsterRows[idx][field] = isNaN(num) ? value : num;
};

// De gedaante omzetten geldt voor de hele party, niet alleen voor dit gevecht.
// De server hersynchroniseert de bibliotheekregel, dus daarna halen we de
// monsters opnieuw op en zetten we de HP van deze rij op wat de nieuwe versie
// zegt — anders staat er een gedaante met de cijfers van de vorige.
async function _encTierChange(idx, tierId) {
  const rij = _encMonsterRows[idx];
  const m = _monsters.find(x => x.id === rij?.monsterId);
  if (!m?.entityId) return;
  try {
    await api.setTier('personages', m.entityId, tierId);
    _monsters = ((await api.listMonsters()).monsters || []).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'));
    const nieuw = _monsters.find(x => x.id === rij.monsterId);
    if (nieuw) rij.hp = nieuw.maxHp ?? rij.hp;
    _renderEncounterEditor();
  } catch (e) { alert('Gedaante omzetten mislukt: ' + e.message); }
}

function _encRowRoll(idx) {
  const r = _encMonsterRows[idx];
  if (!r) return;
  r.hpRoll = !r.hpRoll;
  _renderEncounterEditor();
}

function _encHpAlles(aan) {
  for (const r of _encMonsterRows) {
    if (_encHeeftWorp(r.monsterId)) r.hpRoll = !!aan;
  }
  _renderEncounterEditor();
}

function _encPickBackdrop() {
  window.mediaPicker.open({
    type: 'afbeelding',
    suggestedName: ((_encName || '').trim().toLowerCase().replace(/\s+/g, '-') || 'encounter') + '-backdrop',
    onSelect: (fileId) => {
      _encBackdropId = fileId;
      _renderEncounterEditor();
    },
  });
}

function _encBackdropClear() {
  // Alleen de verwijzing wissen — bestand kan elders gebruikt worden.
  _encBackdropId = null;
  _renderEncounterEditor();
};

// ── Gevecht ──

function _setupTypeChange(type) {
  // 'Metgezellen' is een actie, geen deelnemer-type: voeg de geadopteerde huisdieren toe
  // en laat het type ongewijzigd (de dropdown springt bij de re-render terug).
  if (type === 'companions') { _voegMetgezellen(); return; }
  _setupSelectedType     = type;
  _setupSelectedPresetId  = null;
  _setupSelectedEntityId  = null;
  _renderGevecht();
};

// Zoekbaar monster kiezen (datalist): resolvet getypte naam → id, hergebruikt _setupPresetChange.
// Eén zoekveld, drie uitkomsten: een monster, een kaartje, of — als er niets
// matcht — de naam die je zelf tikte. Die laatste blijft gewoon staan.
function _setupZoek(veld) {
  const naam = (veld?.value || '').trim();
  const l = naam.toLowerCase();
  const m = naam && _monsters.find(x => (x.name || '').toLowerCase() === l);
  if (m) { _setupSelectedEntityId = null; _setupPresetChange(m.id); return; }
  const e = naam && _setupPersonages.find(x => (x.name || '').toLowerCase() === l && x.stats);
  if (e) { _setupSelectedPresetId = null; _setupEntityChange(e.id); return; }
  _setupSelectedPresetId = null;
  _setupSelectedEntityId = null;
}

function _setupMonsterPick(name) {
  const n = (name || '').trim().toLowerCase();
  const m = _monsters.find(x => (x.name || '').toLowerCase() === n);
  _setupPresetChange(m ? m.id : '');
}

function _setupPresetChange(presetId) {
  _setupSelectedPresetId = presetId || null;
  const m = _monsters.find(x => x.id === presetId);
  const nameEl  = document.getElementById('dm-setup-name')
               || document.getElementById('dm-setup-monster-search');
  const initEl  = document.getElementById('dm-setup-init');
  const maxhpEl = document.getElementById('dm-setup-maxhp');
  const acEl    = document.getElementById('dm-setup-ac');
  if (m) {
    if (nameEl)  nameEl.value  = m.name;
    if (initEl)  initEl.value  = m.initiative;
    if (maxhpEl) maxhpEl.value = m.maxHp;
    // Het statblock schrijft AC soms als "15 (natural armor)"; we pakken het getal.
    if (acEl) acEl.value = parseInt(m.statblock?.ac) || '';
  } else if (document.getElementById('dm-setup-name')) {
    // Alleen een écht naamveld mag leeggemaakt worden. Is het zoekveld tegelijk
    // het naamveld, dan staat daar de naam die de DM zelf tikte — die wissen is
    // precies wat je niet wilt (en dat deed hij).
    nameEl.value = '';
    if (acEl) acEl.value = '';
  } else if (acEl) {
    acEl.value = '';
  }
};

async function _setupEntityChange(entityId) {
  _setupSelectedEntityId = entityId || null;
  const e = _setupPersonages.find(x => x.id === entityId);
  const nameEl  = document.getElementById('dm-setup-name')
               || document.getElementById('dm-setup-monster-search');
  const maxhpEl = document.getElementById('dm-setup-maxhp');
  if (!e) {
    if (document.getElementById('dm-setup-name')) nameEl.value = '';
    return;
  }
  if (nameEl) nameEl.value = e.name;
  const acEl2 = document.getElementById('dm-setup-ac');
  if (acEl2) acEl2.value = parseInt(e.stats?.ac) || '';
  // Vul het HP-veld met het actuele HP uit dm-state (niet het statblock-maximum)
  let maxHp   = parseInt(e.stats?.hp) || 10;
  let current = maxHp;
  try {
    const hpData = await api.getPlayerHp(e.id);
    if (hpData.max     != null) maxHp   = hpData.max;
    if (hpData.current != null) current = hpData.current;
    else current = maxHp;
  } catch (_) {}
  if (maxhpEl) {
    maxhpEl.value       = current;
    maxhpEl.title       = `Huidig: ${current} / Max: ${maxHp}`;
    maxhpEl.placeholder = `HP (max ${maxHp})`;
    // Sla max op als data-attribuut zodat _setupAddSubmit het kan gebruiken
    maxhpEl.dataset.maxHp = maxHp;
  }
};

// Synchroniseert hp én maxHp van bestaande speler-combatants met dm-state
async function _syncSpelerHp() {
  if (!_combat?.combatants) return;
  const playerCombatants = _combat.combatants.filter(c => c.type === 'player' && c.entityId);
  for (const c of playerCombatants) {
    try {
      const hpData = await api.getPlayerHp(c.entityId);
      const patch = {};
      if (hpData.max     != null && hpData.max     !== c.maxHp) patch.maxHp = hpData.max;
      if (hpData.current != null && hpData.current !== c.hp)    patch.hp    = hpData.current;
      if (Object.keys(patch).length) await api.updateCombatant(c.id, patch);
    } catch (_) {}
  }
  _combat = await api.getCombat().catch(() => _combat);
};

async function _autoAddSpelers() {
  // Wie vanavond niet aan tafel zit, hoort ook niet in het gevecht te staan —
  // dat was elke sessie handwerk om weer weg te klikken.
  const weg = new Set(window._groepAfwezig || []);
  const spelers = _setupPersonages.filter(e =>
    e.subtype === 'speler' &&
    (!window._activeGroupId || e.data?.groep === window._activeGroupId) &&
    !weg.has(e.id)
  );
  for (const e of spelers) {
    let maxHp   = parseInt(e.stats?.hp) || 10;
    let current = maxHp;
    try {
      const hpData = await api.getPlayerHp(e.id);
      if (hpData.max     != null) maxHp   = hpData.max;
      if (hpData.current != null) current = hpData.current;
      else current = maxHp; // geen opgeslagen current → gebruik max
    } catch (_) {}
    await api.addCombatant({
      name:       e.name,
      type:       'player',
      initiative: 10,
      hp:         current,
      maxHp:      maxHp,
      entityId:   e.id,
    }).catch(() => {});
  }
  _combat = await api.getCombat().catch(() => _combat);
};

// Houd de deelnemers in lijn met de actieve groep zolang het gevecht níet actief is:
// verwijder speler-deelnemers van een ándere groep (bv. blijven staan van een vorige
// testsessie), en vul aan met de actieve-groep-spelers als er geen speler meer over is.
async function _syncParty() {
  if (!_combat) _combat = await api.getCombat().catch(() => null);
  const grp = window._activeGroupId;
  const spelers = _setupPersonages.filter(e => e.subtype === 'speler');
  const foreign = new Set(grp ? spelers.filter(e => e.data?.groep && e.data.groep !== grp).map(e => e.id) : []);
  let changed = false;
  for (const c of (_combat?.combatants || [])) {
    if (c.type === 'player' && c.entityId && foreign.has(c.entityId)) {
      await api.removeCombatant(c.id).catch(() => {});
      changed = true;
    }
  }
  if (changed) _combat = await api.getCombat().catch(() => _combat);
  const stillPlayers = (_combat?.combatants || []).filter(c => c.type === 'player');
  if (grp && stillPlayers.length === 0) await _autoAddSpelers();
  await _syncSpelerHp();
}

async function _setupAddSubmit() {
  // Geen naamveld? Dan draagt het zoekveld de naam — of je nu een monster uit
  // de lijst koos of zelf iets tikte.
  const name       = (document.getElementById('dm-setup-name')
                   || document.getElementById('dm-setup-monster-search'))?.value.trim();
  const init       = parseInt(document.getElementById('dm-setup-init')?.value) || 0;
  const maxhpEl    = document.getElementById('dm-setup-maxhp');
  // Voor spelers: het veld bevat het actuele HP; maxHp staat in data-maxHp
  const isPlayer   = _setupSelectedType === 'player' && _setupSelectedEntityId;
  const currentHp  = parseInt(maxhpEl?.value) || 10;
  const maxHp      = isPlayer && maxhpEl?.dataset?.maxHp
    ? parseInt(maxhpEl.dataset.maxHp) || currentHp
    : currentHp;
  if (!name) return;

  // AC hoort bij init en HP: zonder AC moet je tijdens het gevecht alsnog naar
  // het statblock. Leeg laten mag — dan blijft het veld gewoon leeg.
  const acVeld = document.getElementById('dm-setup-ac')?.value.trim();
  const payload = { name, type: _setupSelectedType, initiative: init, hp: currentHp, maxHp };
  if (acVeld !== '' && acVeld != null) payload.ac = acVeld;

  // **Een summon of medestander mag net zo goed uit de bibliotheek komen.**
  // Het zoekveld hierboven biedt hem ook aan bij die twee (`_metStatblok`) en
  // zet kaartjes met `kant: bondgenoot` er zelfs bovenaan — maar hier stond
  // `=== 'monster'`, dus werd je keuze bij het opslaan weggegooid: geen
  // `presetId` betekent geen statblok onder de statblok-knop en geen portret
  // op de token. Je koos een Owl en kreeg een naam met 1 HP.
  if (['monster', 'ally', 'summon'].includes(_setupSelectedType) && _setupSelectedPresetId) {
    const m = _monsters.find(x => x.id === _setupSelectedPresetId);
    if (m) {
      payload.presetId   = m.id;
      payload.imageId    = m.imageId    || null;
      payload.backdropId = m.backdropId || null;
    }
  }

  // En hetzelfde voor een **kaartje**: `summon` ontbrak in deze lijst, terwijl
  // het zoekveld er wél kaartjes voor aanbiedt. Een familiar die als kaartje
  // bestaat verloor zo zijn koppeling.
  if (['player', 'ally', 'monster', 'summon'].includes(_setupSelectedType) && _setupSelectedEntityId) {
    payload.entityId = _setupSelectedEntityId;
  }

  try {
    await api.addCombatant(payload);
    _setupSelectedPresetId = null;
    _setupSelectedEntityId = null;
    _renderGevecht();
  } catch (e) { alert('Fout: ' + e.message); }
};

// Voeg de geadopteerde huisdieren van de party toe als summons (geschaalde statblock).
async function _voegMetgezellen() {
  try {
    const res = await api.voegMetgezellen();
    if (!res.added || res.added.length === 0) {
      alert('Geen metgezellen om toe te voegen — de party heeft geen geadopteerde dieren, of ze staan al in het gevecht.');
    }
    _combat = await api.getCombat().catch(() => _combat);
    _renderGevecht();
  } catch (e) { alert('Fout: ' + e.message); }
};

async function _setupInitChange(combatantId, value) {
  const init = parseInt(value);
  if (isNaN(init)) return;
  try {
    await api.updateCombatant(combatantId, { initiative: init });
    const c = _combat?.combatants?.find(x => x.id === combatantId);
    if (c) c.initiative = init;
  } catch (e) { /* stil falen */ }
};

async function _setupReset() {
  if (!confirm('Opnieuw beginnen?\n\nIedereen gaat uit het gevecht en de spelers van de actieve party komen er weer in, met hun huidige HP. Wie vanavond niet meespeelt blijft weg.')) return;
  try {
    await api.endCombat();
    _combat = { active: false, round: 1, currentTurn: 0, combatants: [] };
    _renderCombatOverlay(_combat);
    await _autoAddSpelers();
    _renderGevecht();
  } catch (e) { alert('Fout: ' + e.message); }
};

async function _combatStart() {
  if ((_combat?.combatants?.length || 0) === 0) {
    alert('Voeg eerst deelnemers toe.'); return;
  }
  try {
    _combat = await api.startCombat();
    _renderGevecht();
    _renderCombatOverlay(_combat);
  } catch (e) { alert('Fout: ' + e.message); }
};

// AC is bewerkbaar: Haste, Shield en Mage Armor veranderen 'm tijdens het gevecht.
async function _combatAcChange(id, val) {
  const ac = acGetal(val);
  try { await api.updateCombatant(id, { ac }); } catch (e) { _showToast('Kon AC niet opslaan'); }
}

// HP-schuif. Tijdens het slepen alleen lokaal bijwerken (anders vuurt elke pixel
// een request af); pas bij loslaten — onchange — gaat het naar de server.
async function _combatHpSlide(id, val, commit) {
  const hpVal = Math.max(0, parseInt(val) || 0);
  const c = _combat?.combatants?.find(x => x.id === id);
  if (c) c.hp = hpVal;
  const num  = document.getElementById(`co-hp-num-${id}`);
  const fill = document.getElementById(`co-hp-fill-${id}`);
  if (num)  num.value = hpVal;
  if (fill && c?.maxHp) fill.style.width = Math.max(0, Math.min(100, (hpVal / c.maxHp) * 100)) + '%';
  if (!commit) return;
  try { await api.updateCombatant(id, { hp: hpVal }); } catch (e) { _showToast('Kon HP niet opslaan'); }
}

// Temporary HP stapelen niet: een nieuwe hoeveelheid vervangt de oude alleen als
// hij hoger is. 0 invullen haalt ze weg.
async function _combatApplyThp(id) {
  const inp = document.getElementById(`co-dmg-input-${id}`);
  const val = parseInt(inp?.value);
  if (!Number.isFinite(val) || val < 0) { _showToast('Vul eerst een aantal Temporary HP in'); return; }
  const c = _combat?.combatants?.find(x => x.id === id);
  const huidig = c?.tempHp || 0;
  if (val > 0 && val <= huidig) {
    _showToast(`${c?.name || 'Deze combatant'} heeft al ${huidig} Temporary HP — die stapelen niet.`);
    if (inp) inp.value = '';
    return;
  }
  try {
    await api.updateCombatant(id, { tempHp: val });
    if (inp) inp.value = '';
  } catch (e) { _showToast('Kon Temporary HP niet opslaan'); }
}

// Conditie toevoegen via het zoekveld: naam → id, zoals de entiteit-kiezers.
async function _combatCondAdd(id, input) {
  const naam = String(input?.value || '').trim();
  if (!naam) return;
  const cond = CONDITIONS.find(x => x.label.toLowerCase() === naam.toLowerCase())
            || CONDITIONS.find(x => x.label.toLowerCase().startsWith(naam.toLowerCase()));
  if (!cond) {
    input.classList.add('co-input--err');
    setTimeout(() => input.classList.remove('co-input--err'), 900);
    return;
  }
  input.value = '';
  const c = _combat?.combatants?.find(x => x.id === id);
  if ((c?.conditions || []).includes(cond.id)) return;   // stond er al
  await _combatCondToggle(id, cond.id);
}

async function _combatEnd() {
  if (!confirm('Gevecht beëindigen? Het gevechtslog wordt bij de actieve akte opgeslagen.')) return;
  try {
    const r = await api.endCombat();
    _combat = { active: false, round: 1, currentTurn: 0, combatants: [] };
    _renderGevecht();
    _renderCombatOverlay(_combat);
    // Na de afloop, niet ervoor: eerst mag het tafelscherm zijn aftiteling
    // spelen, dan komt de administratie.
    window._vervalVraag(r?.vervalt, 'gevecht');
  } catch (e) { alert('Fout: ' + e.message); }
};

// Geeft de indices terug van alle deelnemers die dezelfde beurt delen.
// Monsters met dezelfde initiative delen een beurt; spelers + summons op gelijk initiative ook.
function _getTurnGroup(combatants, currentTurn) {
  const current = combatants[currentTurn];
  if (!current) return [currentTurn];
  const init = current.initiative;
  if (current.type === 'monster') {
    return combatants
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.type === 'monster' && c.initiative === init)
      .map(({ i }) => i);
  }
  if (current.type === 'player' || current.type === 'summon') {
    // Speler + alle summons met hetzelfde initiative handelen samen
    return combatants
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => (c.type === 'player' || c.type === 'summon') && c.initiative === init)
      .map(({ i }) => i);
  }
  return [currentTurn];
};

async function _combatNextTurn() {
  if (!_combat?.active) return;
  const cs = _combat.combatants;
  const n = cs.length;
  if (n === 0) return;
  const group = _getTurnGroup(cs, _combat.currentTurn);
  const last  = Math.max(...group);
  const next  = (last + 1) % n;
  let round   = _combat.round;
  if (next === 0) round++;
  try { await api.updateCombat({ currentTurn: next, round }); }
  catch (e) { alert('Fout: ' + e.message); }
};

async function _combatPrevTurn() {
  if (!_combat?.active) return;
  const cs = _combat.combatants;
  const n = cs.length;
  if (n === 0) return;
  const group      = _getTurnGroup(cs, _combat.currentTurn);
  const first      = Math.min(...group);
  const prevIndex  = (first - 1 + n) % n;
  const prevGroup  = _getTurnGroup(cs, prevIndex);
  const prevStart  = Math.min(...prevGroup);
  let round        = _combat.round;
  if (first === 0 && round > 1) round--;
  try { await api.updateCombat({ currentTurn: prevStart, round }); }
  catch (e) { alert('Fout: ' + e.message); }
};

function _combatAddTypeChange(type) {
  // **De bibliotheek hoort ook bij een summon en een medestander.** Hier stond
  // `type !== 'monster'`, dus verdween de keuzelijst met wezens zodra je
  // Summon of Medestander koos — precies het type waarvoor je hem wilt. Je
  // moest dan naam, initiative en HP met de hand tikken en kreeg geen
  // statblok en geen portret. Alleen bij een **speler** heeft hij geen zin:
  // dat is een personage, geen wezen uit de bibliotheek.
  const uitBibliotheek = type !== 'player';
  const presetRow = document.getElementById('co-add-preset-row');
  if (presetRow) presetRow.classList.toggle('hidden', !uitBibliotheek);
  const preset = document.getElementById('co-add-preset');
  if (preset && !uitBibliotheek) preset.value = '';
};

function _combatAddPresetChange(presetId) {
  if (!presetId) return;
  const m = _monsters.find(x => x.id === presetId);
  if (!m) return;
  const nameEl = document.getElementById('co-add-name');
  const initEl = document.getElementById('co-add-init');
  const hpEl   = document.getElementById('co-add-maxhp');
  if (nameEl) nameEl.value = m.name;
  if (initEl) initEl.value = m.initiative ?? 10;
  if (hpEl)   hpEl.value   = m.maxHp ?? 10;
};

async function _combatAddSubmit() {
  const name    = document.getElementById('co-add-name')?.value.trim();
  const type    = document.getElementById('co-add-type')?.value || 'monster';
  const init    = parseInt(document.getElementById('co-add-init')?.value) || 0;
  const maxHp   = parseInt(document.getElementById('co-add-maxhp')?.value) || 10;
  const presetId = document.getElementById('co-add-preset')?.value || null;
  if (!name) return;
  const preset  = presetId ? _monsters.find(x => x.id === presetId) : null;
  try {
    await api.addCombatant({
      name, type, initiative: init, hp: maxHp, maxHp,
      // AC hoort bij init en HP — zonder dat moet je tijdens het gevecht alsnog
      // het statblok openen. Het statblok schrijft hem soms als "15 (natural
      // armor)", dus we pakken het getal, net als in het opstelscherm.
      ...(preset ? { imageId: preset.imageId || null, backdropId: preset.backdropId || null,
                     presetId: preset.id, ac: parseInt(preset.statblock?.ac) || '' } : {})
    });
    document.getElementById('co-add-form')?.classList.add('hidden');
  } catch (e) { alert('Fout: ' + e.message); }
};

async function _combatApplyDamage(id) {
  const inp = document.getElementById('co-dmg-input-' + id);
  const amount = parseInt(inp?.value);
  if (!amount || amount <= 0) return;
  await _combatHpChange(id, -amount);
  if (inp) inp.value = '';
};

async function _combatApplyHeal(id) {
  const inp = document.getElementById('co-dmg-input-' + id);
  const amount = parseInt(inp?.value);
  if (!amount || amount <= 0) return;
  await _combatHpChange(id, amount);
  if (inp) inp.value = '';
};

// Een mislukte schrijfactie in een gevecht hoort niet in de console te
// verdwijnen. Deze twaalf knoppen — HP, temp HP, initiative, condities, death
// saves — gebruik je midden in een sessie; als er dan niets gebeurt moet je
// wéten of het aankwam, niet raden. De melding noemt de fout, want "er ging
// iets mis" helpt niemand verder.
function _combatFout(e) {
  console.error(e);
  // De lokale toast, niet `window._showToast`: dit paneel heeft zijn eigen
  // (die de tekst veilig via textContent zet) en die wordt hier overal
  // gebruikt. De globale heeft bovendien een andere handtekening — daar is het
  // tweede argument een klikactie, geen duur.
  _showToast(`${icon('x')} Wijziging niet opgeslagen: ${e?.message || 'onbekende fout'}`, 5000);
}

async function _combatHpChange(id, delta) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;
  try {
    if (delta < 0) {
      // Schade: drain eerst THP, dan reguliere HP
      const tempHp    = c.tempHp || 0;
      const tempDrain = Math.min(tempHp, -delta);
      const hpDamage  = (-delta) - tempDrain;
      const newHp     = Math.max(0, c.hp - hpDamage);

      // Concentratie-save herinnering
      if (hpDamage > 0 && (c.conditions || []).includes('concentration')) {
        const dc = Math.max(10, Math.ceil(hpDamage / 2));
        _showToast(`${icon('zap')} ${c.name}: concentratie-save DC ${dc}!`);
      }

      const updates = { tempHp: tempHp - tempDrain, hp: newHp };
      // Speler valt op 0 HP → initialiseer death saves
      if (newHp === 0 && c.type === 'player' && (c.hp || 0) > 0) {
        updates.deathSaves = { successes: 0, failures: 0 };
      }
      await api.updateCombatant(id, updates);
    } else {
      // Healing: alleen reguliere HP, nooit boven maxHp
      const newHp  = Math.min(c.maxHp, c.hp + delta);
      const updates = { hp: newHp };
      // Genezen → wis death saves
      if (newHp > 0 && c.deathSaves) updates.deathSaves = { successes: 0, failures: 0 };
      await api.updateCombatant(id, updates);
    }
  } catch (e) { _combatFout(e); }
};

async function _combatHpInput(id, val) {
  const newHp = parseInt(val);
  if (isNaN(newHp)) return;
  const c = _combat?.combatants?.find(x => x.id === id);
  const maxHp    = c?.maxHp ?? 999;
  const clamped  = Math.min(maxHp, Math.max(0, newHp));
  const updates  = { hp: clamped };
  if (c) {
    const damage = (c.hp || 0) - clamped;
    if (damage > 0 && (c.conditions || []).includes('concentration')) {
      const dc = Math.max(10, Math.ceil(damage / 2));
      _showToast(`${icon('zap')} ${c.name}: concentratie-save DC ${dc}!`);
    }
    if (clamped === 0 && c.type === 'player' && (c.hp || 0) > 0)
      updates.deathSaves = { successes: 0, failures: 0 };
    if (clamped > 0 && c.deathSaves)
      updates.deathSaves = { successes: 0, failures: 0 };
  }
  try { await api.updateCombatant(id, updates); }
  catch (e) { _combatFout(e); }
};

// ── Speler past eigen HP aan in gevecht ──

async function _playerHpChange(id, delta) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;
  const newHp = Math.max(0, Math.min(c.maxHp || 999, (c.hp || 0) + delta));
  try { await api.combatPlayerHp(id, newHp); }
  catch (e) { _combatFout(e); }
};

async function _playerHpInput(id, val) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;
  const newHp = Math.max(0, Math.min(c.maxHp || 999, parseInt(val) || 0));
  try { await api.combatPlayerHp(id, newHp); }
  catch (e) { _combatFout(e); }
};

async function _combatThpChange(id, delta) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;
  try { await api.updateCombatant(id, { tempHp: Math.max(0, (c.tempHp || 0) + delta) }); }
  catch (e) { _combatFout(e); }
};

async function _combatThpInput(id, val) {
  const newThp = parseInt(val);
  if (isNaN(newThp)) return;
  try { await api.updateCombatant(id, { tempHp: Math.max(0, newThp) }); }
  catch (e) { _combatFout(e); }
};

async function _combatInitChange(id, val) {
  const init = parseInt(val);
  if (isNaN(init)) return;
  try { await api.updateCombatant(id, { initiative: init }); }
  catch (e) { _combatFout(e); }
};

async function _combatCondToggle(id, condId) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;
  let conditions = [...(c.conditions || [])];
  conditions = conditions.includes(condId)
    ? conditions.filter(x => x !== condId)
    : [...conditions, condId];
  try { await api.updateCombatant(id, { conditions }); }
  catch (e) { _combatFout(e); }
};

async function _combatRemove(id) {
  // Midden in een gevecht is dit onomkeerbaar: de uitgerolde HP, de condities
  // en de plaats in de beurtvolgorde zijn weg, en er is geen ongedaan-maken.
  // De ✕ staat bovendien vlak naast de initiative-invoer. Huisregel: geen
  // destructieve DM-actie zonder een bevestiging die zegt wát er weggaat.
  const c = (_combat?.combatants || []).find(x => x.id === id);
  const naam = c?.name || 'deze deelnemer';
  const hp = (c && c.hp !== undefined && c.maxHp)
    ? ` (${c.hp}/${c.maxHp} HP${(c.conditions || []).length ? `, ${c.conditions.length} condities` : ''})`
    : '';
  if (!confirm(`${naam} uit het gevecht halen?${hp}\n\nDit kan niet ongedaan gemaakt worden.`)) return;
  try { await api.removeCombatant(id); }
  catch (e) { alert('Fout: ' + e.message); }
};

async function _combatSetWinner(winner) {
  try { await api.setCombatWinner(winner); }
  catch (e) { alert('Fout: ' + e.message); }
};

async function _combatDeathSave(id, type) {
  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) return;

  if (type === 'reset') {
    try { await api.updateCombatant(id, { deathSaves: { successes: 0, failures: 0 } }); }
    catch (e) { _combatFout(e); }
    return;
  }
  // Een natuurlijke 20: je staat op met 1 HP. Het tafelscherm maakt er een
  // moment van (zie `gevecht:doodsstrijd` → 'op').
  if (type === 'nat20') {
    const conditions = (c.conditions || []).filter(x => x !== 'unconscious');
    try { await api.updateCombatant(id, { hp: 1, deathSaves: { successes: 0, failures: 0 }, conditions, nat20: true }); }
    catch (e) { _combatFout(e); }
    return;
  }

  const ds = { successes: c.deathSaves?.successes || 0, failures: c.deathSaves?.failures || 0 };
  if (type === 'success')   ds.successes = Math.min(3, ds.successes + 1);
  else if (type === 'nat1') ds.failures  = Math.min(3, ds.failures  + 2);   // een 1 telt dubbel
  else                      ds.failures  = Math.min(3, ds.failures  + 1);

  const updates = { deathSaves: ds };

  if (ds.successes >= 3) {
    // Stabiel: voeg bewusteloos toe, wis death saves
    updates.deathSaves = { successes: 0, failures: 0 };
    updates.conditions = [...new Set([...(c.conditions || []), 'unconscious'])];
    try { await api.updateCombatant(id, updates); }
    catch (e) { _combatFout(e); }
    _showToast(`${c.name} is stabiel — bewusteloos maar levend.`);
  } else if (ds.failures >= 3) {
    try { await api.updateCombatant(id, updates); }
    catch (e) { _combatFout(e); }
    _showToast(`${icon('skull')} ${c.name} is gestorven`);
  } else {
    try { await api.updateCombatant(id, updates); }
    catch (e) { _combatFout(e); }
  }
};

function _showToast(msg, duration = 4500) {
  const existing = document.getElementById('combat-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id        = 'combat-toast';
  el.className = 'combat-toast';
  // Ondersteun een leidend icon()-fragment: render dat als echte SVG, de rest als
  // tekst. Zo blijven dynamische delen (namen, foutteksten) veilig via textContent —
  // alleen ons eigen, vertrouwde icon()-fragment gaat via innerHTML.
  const m = String(msg);
  const iconMatch = m.match(/^\s*(<svg[\s\S]*?<\/svg>)\s*/i);
  if (iconMatch) {
    const span = document.createElement('span');
    span.innerHTML = iconMatch[1];
    el.appendChild(span);
    el.appendChild(document.createTextNode(' ' + m.slice(iconMatch[0].length)));
  } else {
    el.textContent = m;
  }
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => el.classList.add('combat-toast-in'));
  });
  setTimeout(() => {
    el.classList.remove('combat-toast-in');
    setTimeout(() => el.remove(), 350);
  }, duration);
};

// ── Campagnes ─────────────────────────────────────────────────────────────────
// Hier stonden `_loadAndRenderCampagnes` en `_renderCampagnes`: een tweede
// campagnelijst, met een eigen kaartvorm, die nergens werd aangeroepen. De tab
// waar hij in hoorde (`data-tab="campagnes"`) had al geen knop meer in de
// zijbalk. De lijst die je als beheerder écht ziet staat in Instellingen →
// Campagnes (`_renderInstellingen`). Twee weergaven van hetzelfde lopen uit
// elkaar — en dat gebeurde ook: het beheerdersoverzicht belandde eerst in de
// dode variant. Weggehaald 6 okt 2026; staat in de geschiedenis als je hem
// terugwilt.

const _mb = (b) => b >= 1073741824 ? (b / 1073741824).toFixed(1) + ' GB'
  : b >= 1048576 ? Math.round(b / 1048576) + ' MB'
  : Math.max(1, Math.round(b / 1024)) + ' kB';

function _geleden(iso) {
  if (!iso) return 'nooit';
  const d = Math.floor((Date.now() - new Date(iso)) / 86400000);
  if (d <= 0) return 'vandaag';
  if (d === 1) return 'gisteren';
  if (d < 31) return `${d} dagen geleden`;
  const mnd = Math.round(d / 30);
  if (d < 365) return `${mnd} ${mnd === 1 ? 'maand' : 'maanden'} geleden`;
  const jr = Math.round(d / 365);
  return `${jr} jaar geleden`;
}

// Let op: dit verhuist je niet. Elke campagne heeft haar eigen pad (/naam) en je
// sessie hoort bij één campagne; "standaard" bepaalt alleen waar het kale domein
// en een verzoek zónder sessie landen. Wil je erheen: de knop Openen.
// **Een campagne weghalen.** Het meest destructieve dat deze app kan, dus geen
// `confirm()`: dat is één klik, en daar glijd je overheen. De naam moet
// woordelijk overgetypt worden — en dat slot staat ook op de server, want een
// browservenster beschermt niet tegen een tweede tabblad of een herhaald
// verzoek.
//
// Wat erin zit staat erbij. Niet als waarschuwing-in-het-algemeen maar als de
// eigen cijfers van déze campagne: je weet pas wat je weggooit als je ziet
// hoeveel het is.
async function _campagneWeg(id) {
  // De cijfers komen uit dezelfde bron als de kaartjes in de lijst
  // (`GET /campaigns` levert ze mee) — geen tweede route voor hetzelfde.
  let st = {};
  try { st = (await api.getCampaigns())?.stand?.[id] || {}; } catch { /* dan zonder cijfers */ }
  const regels = [
    st.kaartjes != null && `${st.kaartjes} kaartjes`,
    st.spelers  != null && `${st.spelers} spelers`,
    st.partys   != null && `${st.partys} party${st.partys === 1 ? '' : "'s"}`,
    st.bestanden && `${st.bestanden} bestanden`,
  ].filter(Boolean).join(' · ');

  window.app.openModal(`${esc(id)} weghalen`, '', `
    <p class="dm-hint" style="margin-top:0">Hierin zit${regels ? `: <strong>${esc(regels)}</strong>` : ' je hele campagne'}.
      Zijn spelers kunnen er daarna niet meer in.</p>
    <p class="dm-hint">De bestanden worden niet gewist maar verplaatst naar
      <code>data/verwijderd/</code> op de server. Terugzetten kan dus nog, maar niet vanuit de app.</p>
    <div class="dm-form-row">
      <label class="dm-form-label" for="camp-weg-naam">Typ <strong>${esc(id)}</strong> om te bevestigen</label>
      <input id="camp-weg-naam" class="dm-input" autocomplete="off" placeholder="${esc(id)}"
        oninput="document.getElementById('camp-weg-knop').disabled = this.value !== '${escArg(id)}'">
    </div>
    <div class="dm-form-row">
      <button id="camp-weg-knop" class="dm-btn dm-btn-danger" disabled
        onclick="window.dmPanel.campagneWegDoen('${escArg(id)}')">${icon('trash')} Weghalen</button>
    </div>`);
  setTimeout(() => document.getElementById('camp-weg-naam')?.focus(), 60);
}

async function _campagneWegDoen(id) {
  const veld = document.getElementById('camp-weg-naam');
  // De server controleert dit ook; hier staat het zodat de knop niet iets
  // belooft wat daar alsnog afketst.
  if (!veld || veld.value !== id) return;
  try {
    const r = await api.verwijderCampagne(id, veld.value);
    window.app.closeModal();
    window._showToast?.(`${icon('trash')} ${esc(id)} weggehaald — bewaard als ${esc(r.archief || 'archief')}.`);
    await _renderInstellingen();
  } catch (err) {
    alert('Weghalen mislukt: ' + err.message);
  }
}

async function _campagneSwitchTo(id) {
  if (!confirm(`"${id}" de standaardcampagne maken?\n\nDaar komt iemand voortaan uit die grisburgh.nl zonder pad opent. Je blijft zelf gewoon waar je bent.`)) return;
  try {
    await api.switchCampaign(id);
    await _renderInstellingen();
  } catch (err) {
    alert('Instellen mislukt: ' + err.message);
  }
};

// De onderdelen die deze DM mag hebben, met een vinkje per stuk. Uitzetten
// schrijft naar `meta.modulesUit`; aanzetten kan alleen tot wat de beheerder
// vrijgaf — daarboven staat het vinkje er simpelweg niet.
const _MOD_GROEPNAAM = { wereld: 'Je wereld', spel: 'Het spel', sfeer: 'Sfeer', dienst: 'Diensten', overig: 'Overig' };

function _instModulesHtml(meta) {
  const cat  = meta?.moduleCatalogus || [];
  const vrij = meta?.modulesVrij || meta?.modules || {};
  const nu   = meta?.modules || {};
  const bruikbaar = cat.filter(m => vrij[m.id]);
  if (!bruikbaar.length) return '<p class="dm-hint">Er staat nog niets voor je klaar. Vraag de beheerder welke onderdelen je krijgt.</p>';
  const groepen = [...new Set(bruikbaar.map(m => m.groep || 'overig'))];
  const vink = (m) => `
      <label class="dm-module-item${m.ouder ? ' dm-module-item--deel' : ''}">
        <input type="checkbox" class="inst-mod-vink" value="${esc(m.id)}" ${nu[m.id] ? 'checked' : ''}>
        <span>${esc(m.label || m.id)}</span>
      </label>`;
  return groepen.map(g => {
    const inGroep = bruikbaar.filter(m => (m.groep || 'overig') === g);
    // **Een deel hoort onder zijn eigen dienst.** De catalogus zet alle
    // deelfuncties achteraan, en die volgorde werd hier letterlijk gevolgd —
    // dus hingen de tap, de roddels, de eden en het strijdperk allemaal onder
    // de magizoöloog, puur omdat die toevallig de laatste dienst in de lijst
    // is. Nu komt elk deel meteen achter de dienst waar het bij hoort, en de
    // inspringing zegt dus iets.
    const delenVan = (id) => inGroep.filter(x => x.ouder === id);
    const rijen = inGroep.filter(m => !m.ouder)
      .map(m => vink(m) + delenVan(m.id).map(vink).join(''))
      .join('');
    // Een deel waarvan de dienst niet in deze groep vrijgegeven is zou anders
    // stilletjes verdwijnen; die hangt onderaan, zonder inspringing.
    const wees = inGroep.filter(m => m.ouder && !inGroep.some(x => x.id === m.ouder));
    return `<div class="dm-section-label">${esc(_MOD_GROEPNAAM[g] || g)}</div>${rijen}${wees.map(vink).join('')}`;
  }).join('')
    + _bewaarMerk('modules');
}

// Wat aan staat gaat óók mee: "niet uitgevinkt" betekent niet vanzelf "aan", want de startset
// bepaalt wat er standaard staat.
_bewaar.registreer('modules', {
  lees() {
    const v = [...document.querySelectorAll('.inst-mod-vink')];
    return { uit: v.filter(x => !x.checked).map(x => x.value), aan: v.filter(x => x.checked).map(x => x.value) };
  },
  async stuur({ uit, aan }) { await api.saveModulesUit(uit, aan); await _bewaarMeta(); _buildTabs(); },
});

// De knop verschijnt alleen als er echt iets te halen valt.
// Staat er oefenmateriaal? Dan hoort er een knop te zijn om het weg te halen —
// anders blijft het rondslingeren tussen de echte kaartjes.
window._instOefenStand = async () => {
  const rij = document.getElementById('inst-oefenweg');
  if (!rij) return;
  try {
    const pcs = await api.listEntities('personages');
    const lijst = Array.isArray(pcs) ? pcs : (pcs?.personages || []);
    rij.hidden = !lijst.some(e => String(e.id).startsWith('oefen_'));
  } catch { rij.hidden = true; }
};

window._instOefenWeg = async () => {
  if (!confirm('Alle oefenkaartjes weggooien?\n\nDat zijn alleen de kaartjes die de wizard neerzette (herberg, waard, smid, sleutel). Je eigen werk blijft staan.')) return;
  try {
    const r = await api.oefenmateriaalWeg();
    window._showToast?.(`${r.weg} oefenkaartjes weg.`);
    await window._instOefenStand();
  } catch (e) { alert('Weggooien mislukt: ' + e.message); }
};

window._instSpreukbeeldenStand = async () => {
  const rij = document.getElementById('inst-spreukbeelden');
  if (!rij) return;
  try {
    const st = await api.spreukbeeldenStand();
    if (!st || st.eigen || !st.beschikbaar) { rij.hidden = true; return; }
    const lbl = document.getElementById('inst-sb-label');
    const mb = st.bytes ? ` (~${(st.bytes / 1048576).toFixed(0)} MB)` : '';
    if (lbl) lbl.textContent = st.hier
      ? `Nog ${st.beschikbaar - st.hier} afbeeldingen bij spells ophalen${mb}`
      : `Beeld bij ${st.beschikbaar} spells overnemen${mb}`;
    rij.hidden = st.hier >= st.beschikbaar;
  } catch { rij.hidden = true; }
};

// Hetzelfde als hierboven, maar voor het Heldenboek. Daar hangt het beeld aan
// een **verwijzing** (`meta.heldenboek` en de `img` op een feature-regel) en
// niet aan een bestandsnaam, dus de route schrijft die verwijzingen mee — zie
// `/bron/heldenboekbeelden`. Hier is het verschil alleen de knop.
window._instHbBeeldenStand = async () => {
  const rij = document.getElementById('inst-hbbeelden');
  if (!rij) return;
  try {
    const st = await api.heldenboekbeeldenStand();
    if (!st || st.eigen || !st.beschikbaar) { rij.hidden = true; return; }
    const lbl = document.getElementById('inst-hb-label');
    const mb = st.bytes ? ` (~${(st.bytes / 1048576).toFixed(0)} MB)` : '';
    if (lbl) lbl.textContent = st.hier
      ? `Nog ${Math.max(0, st.beschikbaar - st.hier)} afbeeldingen in het Heldenboek ophalen${mb}`
      : `Beeld bij ${st.beschikbaar} kaartjes in het Heldenboek overnemen${mb}`;
    rij.hidden = st.hier >= st.beschikbaar;
  } catch { rij.hidden = true; }
};

window._instHbBeelden = async () => {
  try {
    const r = await api.heldenboekbeeldenHalen();
    const erbij = [r.kaarten ? `${r.kaarten} kaartjes` : '', r.features ? `${r.features} features` : '']
      .filter(Boolean).join(' en ');
    window._showToast?.(`${r.gekopieerd} afbeeldingen overgenomen${erbij ? `, bij ${erbij}` : ''}.`);
    await window._instHbBeeldenStand();
  } catch (e) { alert('Ophalen mislukt: ' + e.message); }
};

// En de teksten. Andere afweging dan de beelden — die zijn eigen werk, een
// beschrijving is tekst uit een boek — dus hij staat niet in de seed maar wordt
// op verzoek gekopieerd. Zie `/bron/heldenboekteksten`.
window._instHbTekstenStand = async () => {
  const rij = document.getElementById('inst-hbteksten');
  if (!rij) return;
  try {
    const st = await api.heldenboekTekstenStand();
    if (!st || st.eigen || !st.beschikbaar) { rij.hidden = true; return; }
    const lbl = document.getElementById('inst-hbt-label');
    if (lbl) lbl.textContent = `Beschrijving bij ${st.beschikbaar} kaartjes in het Heldenboek overnemen`;
    rij.hidden = false;
  } catch { rij.hidden = true; }
};

window._instHbTeksten = async () => {
  if (!confirm('Beschrijvingen uit de beheercampagne overnemen?\n\n'
    + 'Dit zijn teksten uit de boeken; ze worden niet meegeleverd maar gekopieerd. '
    + 'Doe dit alleen voor een DM die diezelfde boeken heeft.\n\n'
    + 'Wat je zelf al schreef blijft staan. Let op: hierna heeft deze campagne '
    + 'een eigen progressie en krijgt hij latere verbeteringen aan de meegeleverde '
    + 'lijst niet meer vanzelf mee.')) return;
  try {
    const r = await api.heldenboekTekstenHalen();
    const delen = [r.features ? `${r.features} features` : '', r.houders ? `${r.houders} kaarten` : '']
      .filter(Boolean).join(' en ');
    window._showToast?.(`Beschrijving overgenomen bij ${delen || 'niets'}${r.overgeslagen ? `; ${r.overgeslagen} hadden al tekst` : ''}.`);
    await window._instHbTekstenStand();
    window.vaardigheden?.herlaad?.();
  } catch (e) { alert('Ophalen mislukt: ' + e.message); }
};

window._instSpreukbeelden = async () => {
  try {
    const r = await api.spreukbeeldenHalen();
    window._showToast?.(`${r.gekopieerd} afbeeldingen overgenomen${r.overgeslagen ? `, ${r.overgeslagen} stonden er al` : ''}.`);
    await window._instSpreukbeeldenStand();
  } catch (e) { alert('Ophalen mislukt: ' + e.message); }
};

function _campagneCreate() {
  const form = document.getElementById('campagne-create-form');
  if (form) { form.style.display = 'block'; document.getElementById('campagne-new-title')?.focus(); }
};

// Het adres volgt de naam tot je het zelf aanraakt: kleine letters, geen
// accenten, spaties worden streepjes — de tekens die een campagne-id mag hebben.
function _campagneAdresVolg(naam) {
  const veld = document.getElementById('campagne-new-id');
  if (!veld || veld.dataset.zelf) return;
  veld.value = String(naam || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

async function _campagneSubmit() {
  const id       = document.getElementById('campagne-new-id')?.value.trim();
  const title    = document.getElementById('campagne-new-title')?.value.trim();
  const subtitle = document.getElementById('campagne-new-subtitle')?.value.trim();
  // Themakeuze is uit het paneel: twee smaken (fantasy en Harry Potter) is geen
  // keuze maar een restant. Een nieuwe campagne krijgt het standaardthema; de
  // bestaande houden wat ze hebben. Zie docs/todo.md — er komt een echte reeks.
  const theme    = 'default';
  const errEl    = document.getElementById('campagne-create-error');
  if (!id) { if (errEl) errEl.textContent = 'Vul een ID in.'; return; }
  if (errEl) errEl.textContent = '';
  const pw = document.getElementById('campagne-new-pw')?.value || '';
  if (pw && pw.length < 8) { if (errEl) errEl.textContent = 'Kies een DM-wachtwoord van minstens 8 tekens.'; return; }
  try {
    const systeem = document.getElementById('campagne-new-systeem')?.value === 'xp' ? 'xp' : 'milestone';
    await api.createCampaign(id, { appTitle: title || id, appSubtitle: subtitle, theme,
      levelup: { systeem } }, pw);
    // Aangemaakt worden en er niet heen kunnen is een rare uitkomst; dus meteen
    // de weg wijzen. Openen betekent inloggen met het zojuist gezette wachtwoord.
    if (confirm(`Campagne "${title || id}" is aangemaakt.\n\nNu openen? Je logt daar in met het wachtwoord dat je net hebt gezet.`)) {
      location.href = `/${encodeURIComponent(id)}`;
      return;
    }
    await _renderInstellingen();
  } catch (err) {
    if (errEl) errEl.textContent = 'Aanmaken mislukt: ' + err.message;
  }
};

// ── Herberg instellingen ───────────────────────────────────────────────────────

// ── Wereld (Grisburgh verlaten) ───────────────────────────────────────────────

let _hbPersonages = [];
let _hbLocaties   = [];      // voor de koppeling aan het locatiekaartje
let _hbVoorwerpen = [];      // voor de koppeling van menu-items aan kaartjes
let _hbPendingBackdropId = null;
let _hbMenu = [];   // werkkopie van het "Aan de tap"-menu tijdens bewerken
let _hbTables = [];
let _rustPendingVeldBg = null;
let _rustPendingKorteBg = null;

// ── Diensten-backdrops via de mediabibliotheek ──────────────────────────────
// Alle diensten delen één picker-flow. De registry koppelt elke dienst aan z'n
// preview-element + de manier waarop de "pending backdrop"-state wordt gezet
// (sommige zijn module-vars, andere window-globals — bestaande save-logica
// leest die door).
// Per dienst: waar de voorbeeldafbeelding staat, hoe een nieuw bestand mag
// heten, en waar de nog niet opgeslagen keuze geparkeerd wordt. `get` hoort bij
// `set`: `_dienstBackdropUit` moet "niet aangeraakt" (null) kunnen
// onderscheiden van "weggehaald" ('').
const _SVC_BACKDROP = {
  hb:      { preview: 'hb-backdrop-preview',      suggested: 'herberg-backdrop',   set: v => { _hbPendingBackdropId = v; },        get: () => _hbPendingBackdropId },
  ts:      { preview: 'ts-backdrop-preview',      suggested: 'gokhuis-backdrop',   set: v => { window._tsBackdropPending = v; },    get: () => window._tsBackdropPending },
  gock:    { preview: 'gock-backdrop-preview',    suggested: 'detective-backdrop', set: v => { window._gockBackdropPending = v; },  get: () => window._gockBackdropPending },
  magizoo: { preview: 'magizoo-backdrop-preview', suggested: 'magizoo-backdrop',   set: v => { window._magizooBackdropPending = v; }, get: () => window._magizooBackdropPending },
  ursula:  { preview: 'ursula-backdrop-preview',  suggested: 'waarzegger-backdrop', set: v => { _ursulaBackdropPending = v; },      get: () => _ursulaBackdropPending },
  tempel:  { preview: 'tempel-backdrop-preview',  suggested: 'tempel-backdrop',    set: v => { _tempelBackdropPending = v; },       get: () => _tempelBackdropPending },
  woek:    { preview: 'woek-backdrop-preview',    suggested: 'woekeraar-backdrop', set: v => { window._woekBackdropPending = v; },  get: () => window._woekBackdropPending },
};

function _updateBackdropPreview(previewId, fileId) {
  const el = document.getElementById(previewId);
  if (!el) return;
  if (el.tagName === 'IMG') { el.src = api.fileUrl(fileId); el.style.display = ''; return; }
  // Placeholder-<span> vervangen door een echte <img>
  const img = document.createElement('img');
  img.id = previewId;
  img.src = api.fileUrl(fileId);
  img.style.cssText = 'width:100%;max-height:100px;object-fit:cover;border-radius:6px;border:1px solid rgba(196,168,122,0.3)';
  el.replaceWith(img);
}

window._pickServiceBackdrop = (svc) => {
  const cfg = _SVC_BACKDROP[svc];
  if (!cfg) return;
  window.mediaPicker.open({
    type: 'afbeelding',
    suggestedName: cfg.suggested,
    onSelect: (fileId) => { cfg.set(fileId); _updateBackdropPreview(cfg.preview, fileId); _bewaarRaak(_DIENST_VAN[svc]); },
  });
};

async function _renderHerbergSettings() {
  const el = _tabEl('herberg');
  if (!el) return;
  el.innerHTML = _dmLoading();

  const config = window.app?.state?.meta?.herberg || {};
  try { _hbPersonages = await api.listEntities('personages'); } catch { _hbPersonages = []; }
  try { _hbLocaties   = await api.listEntities('locaties');   } catch { _hbLocaties   = []; }
  try { _hbVoorwerpen = await api.listEntities('voorwerpen'); } catch { _hbVoorwerpen = []; }
  _hbPendingBackdropId = null;
  _hbMenu = Array.isArray(config.menu) ? config.menu.map((m, i) => ({ ...m, id: m.id || `menu_oud_${i}` })) : [];

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'hb', config,
        personages: _hbPersonages, locaties: _hbLocaties,
        naamVoorbeeld: 'De Gouden Leeuw',
        groetVoorbeeld: 'Welkom, {naam}! Wat kan ik voor je betekenen?',
      })}

      ${_dienstSectieKop('moon', 'Overnachten', 'dm_herberg_rust')}
      ${_bedragVeldHtml('hb-overnachting', config.overnachtingPrijs || '1 fl.', { label: 'Prijs per persoon' })}
      <!-- Hoeveel een nacht oplevert hoort bij de roddels; staat die functie
           uit, dan valt er niets op te vangen. -->
      ${window._deelAan?.('herberg-roddels') === false ? '' : `
        <div class="dm-form-row">
          <label class="dm-form-label" for="hb-roddels">Roddels per persoon</label>
          <input id="hb-roddels" class="dm-input" type="number" min="0" max="10"
            value="${Number.isFinite(+config.roddelsPerSpeler) ? +config.roddelsPerSpeler : 2}">
        </div>`}

      ${window._deelAan?.('herberg-tap') === false ? _deelUitHtml('Aan de tap') : `
        ${_dienstSectieKop('beer', 'Aan de tap', 'dm_herberg_tap')}
        <div id="hb-menu-lijst"></div>
        <div class="dm-form-row">
          <button class="dm-btn dm-btn-ghost" onclick="window._hbMenuAdd()" title="Menu-item toevoegen">${icon('plus')} Voeg item toe</button>
        </div>`}

      ${_bewaarMerk('herberg')}
    </div>`;

  _hbRenderMenuLijst();
};

// Rendert de bewerkbare menurijen uit de werkkopie _hbMenu.
function _hbRenderMenuLijst() {
  const el = document.getElementById('hb-menu-lijst');
  if (!el) return;
  const vwDl = `<datalist id="hb-menu-vw-dl">${_hbVoorwerpen.map(v => `<option value="${esc(v.name)}">${esc(v.data?.itemType || '')}</option>`).join('')}</datalist>`;
  el.innerHTML = vwDl + (_hbMenu.length === 0
    ? `<p class="dm-hint" style="padding:4px 0">Nog geen menu-items.</p>`
    : _hbMenu.map((m, i) => {
      // Eén uitklap per regel: het menu was acht velden per drankje op een rij,
      // en bij vier drankjes las dat als een formulier zonder eind. Dicht zie je
      // wat het is en wat het kost; open staat de rest.
      const kaart = _hbVoorwerpen.find(v => v.id === m.entityId);
      return `
      <details class="hb-menu-item" data-id="${esc(m.id || '')}"${m.naam ? '' : ' open'}>
        <summary class="hb-menu-kop">
          <span class="hb-menu-kop-naam">${esc(m.naam || 'Nieuw item')}</span>
          ${m.prijs ? `<span class="hb-menu-kop-prijs">${esc(m.prijs)}</span>` : ''}
          ${kaart ? `<span class="hb-menu-kop-kaart" title="Gekoppeld aan ${esc(kaart.name)}">${icon('package')}</span>` : ''}
        </summary>
        <div class="hb-menu-body">
          <div class="dm-form-row">
            <label class="dm-form-label">Naam</label>
            <input class="dm-input dm-input-sm hb-menu-naam" value="${esc(m.naam || '')}" placeholder="Huisbier">
          </div>
          ${_bedragVeldHtml(`hb-menu-prijs-${i}`, m.prijs || '', { label: 'Prijs', klasse: 'dm-input dm-input-sm' })}
          <div class="dm-form-row">
            <label class="dm-form-label">Beschrijving</label>
            <input class="dm-input dm-input-sm hb-menu-desc" value="${esc(m.beschrijving || '')}"
              placeholder="Wat de speler bij het bestellen leest">
          </div>
          <div class="dm-form-row">
            <label class="dm-form-label">Voorwerpkaartje</label>
            <input class="dm-input dm-input-sm hb-menu-kaart" list="hb-menu-vw-dl" autocomplete="off"
              value="${esc(kaart?.name || '')}"
              placeholder="Zoek een kaartje, of laat leeg…"
              title="Met een kaartje staat de werking op één plek: hetzelfde drankje doet hetzelfde aan de bar en uit je knapzak">
          </div>
          <!-- Genezing en tijdelijke HP staan naast elkaar: een maaltijd lapt je
               op, een borrel geeft je een buffer. Allebei mag een worp zijn. -->
          <div class="dm-feature-row" style="gap:10px">
            <div class="dm-form-row" style="flex:1">
              <label class="dm-form-label">Healing</label>
              <input class="dm-input dm-input-sm hb-menu-heal" value="${esc(String(m.heal ?? '').trim())}" placeholder="1d4+1">
            </div>
            <div class="dm-form-row" style="flex:1">
              <label class="dm-form-label">Temporary Hit Points</label>
              <input class="dm-input dm-input-sm hb-menu-temphp" value="${esc(String(m.tempHp ?? '').trim())}" placeholder="1d6">
            </div>
          </div>
          <!-- Getallen schrijven zichzelf op: HP en tijdelijke HP staan meteen
               op het spelersblad. Een werking in woorden heeft daar ook een plek
               nodig — anders moet de speler hem onthouden. Hij verschijnt als
               badge onder "Aan de tap", met de naam van het drankje erboven, tot
               de volgende lange rust. Eén veld, want de naam is het etiket al.
               (Hangt het item aan een voorwerpkaartje, dan wint dat kaartje.) -->
          <div class="dm-form-row">
            <label class="dm-form-label">Werking in woorden</label>
            <input class="dm-input dm-input-sm hb-menu-werking" value="${esc(m.buffDesc || '')}"
              placeholder="Voordeel op je eerste save — blijft tot je lange rust">
          </div>
          <div class="dm-form-row">
            <button class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-danger" onclick="window._hbMenuRemove(${i})"
              title="Dit item van de kaart halen">${icon('trash')} Verwijderen</button>
          </div>
        </div>
      </details>`;
    }).join(''));
}

// Leest de huidige menurijen terug uit de DOM (behoudt niet-opgeslagen bewerkingen).
function _hbMenuReadDom(oud = []) {
  return [...document.querySelectorAll('#hb-menu-lijst .hb-menu-item')].map((row, i) => ({
    id: row.dataset.id || ('menu_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
    naam: naamOfOud(row.querySelector('.hb-menu-naam')?.value, row.dataset.id, oud),
    prijs: (row.querySelector('[id^="hb-menu-prijs-"]')?.value || '').trim(),
    beschrijving: row.querySelector('.hb-menu-desc')?.value.trim() || '',
    heal: row.querySelector('.hb-menu-heal')?.value.trim() || '',
    tempHp: row.querySelector('.hb-menu-temphp')?.value.trim() || '',
    // De naam van het item is het etiket; dit is wat het doet.
    buffDesc: row.querySelector('.hb-menu-werking')?.value.trim() || '',
    // Naam → id. Een getypte naam die geen kaartje is laat de koppeling leeg;
    // het item blijft dan gewoon tekst, zoals het altijd was.
    entityId: (() => {
      const n = (row.querySelector('.hb-menu-kaart')?.value || '').trim().toLowerCase();
      return n ? (_hbVoorwerpen.find(v => (v.name || '').toLowerCase() === n)?.id || null) : null;
    })(),
  })).filter(m => m.naam);
}

window._hbMenuAdd = () => {
  _hbMenu = _hbMenuReadDom();
  _hbMenu.push({ id: 'menu_' + Date.now().toString(36), naam: '', prijs: '', beschrijving: '', heal: '', tempHp: '', buffDesc: '' });
  _hbRenderMenuLijst();
};

// Het paneel bewaart vanzelf, dus weghalen is meteen weg: vandaar de vraag.
window._hbMenuRemove = (idx) => {
  const rij = document.querySelectorAll('#hb-menu-lijst .hb-menu-item')[idx];
  const naam = rij?.querySelector('.hb-menu-naam')?.value.trim();
  if (naam && !confirm(`"${naam}" van de kaart halen?`)) return;
  rij?.remove();
  _hbMenu = _hbMenuReadDom();
  _hbRenderMenuLijst();
  _bewaarRaak('herberg');
};

// ── De gedeelde beurs, per party ──
// Eén regel per party, want dit is een beheerscherm: de sectie toonde stil
// alleen de áctieve party, en dan verzet je zonder het te zien de beurs van een
// tafel die je niet bedoelde. Dezelfde regel wordt gebruikt in het
// party-kaartje — twee weergaven van hetzelfde saldo lopen vroeg of laat uit
// elkaar, zoals de voorraadtabel van een winkel.
//
// De velden dragen de D&D-afkorting (gp/sp/cp) met de eigen muntnaam als
// tooltip; dat blijft kloppen als een campagne zijn munten hernoemt.
function _beursRegelHtml(g, { kop = true } = {}) {
  const n = window._muntNamen();
  const aan = !!g.beurs?.enabled;
  const veld = (k, afk) => `<label class="dm-munt-veld" title="${esc(n[k])}"><span>${afk}</span>
    <input id="beurs-${k}-${esc(g.id)}" class="dm-input" type="number" min="0" value="${parseInt(g.beurs?.[k]) || 0}"></label>`;
  // Zonder naamkolom (in het party-kaartje) schuift het raster een kolom op;
  // die stand krijgt dus zijn eigen sjabloon.
  return `<div class="dm-beurs-rij${aan ? ' dm-beurs-rij--aan' : ''}${kop ? '' : ' dm-beurs-rij--kaart'}">
    ${kop ? `<span class="dm-beurs-naam">${esc(g.naam)}${g.actief ? ` <span class="dm-beurs-actief" title="De party die nu actief is">actief</span>` : ''}</span>` : ''}
    <button class="dm-btn dm-btn-sm dm-btn-ghost dm-beurs-schakel" onclick="window.dmPanel.beursToggle('${escArg(g.id)}')"
      title="${aan ? 'Iedereen in deze party gebruikt daarna weer zijn eigen beurs' : 'Alle spelers van deze party delen daarna één saldo'}">
      ${aan ? `${icon('coins')} Aan` : `${icon('users')} Uit`}
    </button>
    ${aan ? `<span class="dm-munt-rij">
      ${veld('fl', 'gp')}${veld('kn', 'sp')}${veld('cl', 'cp')}
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.beursOpslaan('${escArg(g.id)}')" title="Nieuw saldo bewaren">${icon('save')} Bijwerken</button>
      <span id="beurs-status-${esc(g.id)}" class="bericht-status hidden"></span>
    </span>` : `<span class="dm-hint dm-beurs-uit">ieder zijn eigen beurs</span>`}
  </div>`;
}

async function _beurzenLaden() {
  try { return (await api.partyCurrencyAlle()).groepen || []; } catch { return []; }
}



window._rustUploadBg = async (welk, file) => {
  if (!file) return;
  const id = `rust-${welk}-bg-` + Date.now();
  try {
    await api.uploadFile(id, file);
    if (welk === 'veld') _rustPendingVeldBg = id; else _rustPendingKorteBg = id;
    // Geen voorbeeld nodig — alleen aangeven dat er een (nieuwe) afbeelding klaarstaat.
    const statusEl = document.getElementById(`rust-${welk}-status`);
    if (statusEl) {
      statusEl.style.color = '#6a9050';
      statusEl.innerHTML = `${icon('check')} Ingesteld`;
    }
    _bewaarRaak('rust');
  } catch (err) { alert('Upload mislukt: ' + err.message); }
};

_bewaar.registreer('rust', {
  lees() {
    const cfg = window.app?.state?.meta?.rust || {};
    return {
      veldBackdropId:      _rustPendingVeldBg  || cfg.veldBackdropId || '',
      korteRustBackdropId: _rustPendingKorteBg || cfg.korteRustBackdropId || '',
      veldEventTableId:    document.getElementById('rust-event-veld')?.value || '',
      herbergEventTableId: document.getElementById('rust-event-herberg')?.value || '',
    };
  },
  async stuur(payload) { await api.saveRust(payload); await _bewaarMeta(); },
});

_bewaar.registreer('herberg', {
  lees() {
    const config = window.app?.state?.meta?.herberg || {};
    const kop = _dienstKopLees('hb');
    const roddels = document.getElementById('hb-roddels');
    return {
      ...kop,
      waard:      _hbPersonages.find(e => e.id === kop.imageId)?.name || '',
      backdropId: _dienstBackdropUit('hb', config),
      overnachtingPrijs: _bedragLees('hb-overnachting'),
      // Staat de roddelfunctie uit, dan is het veld er niet; dan laten we de
      // opgeslagen waarde met rust in plaats van hem op nul te zetten.
      ...(roddels ? { roddelsPerSpeler: Math.max(0, Math.min(10, parseInt(roddels.value) || 0)) } : {}),
      // Staat de tap uit, dan is er geen lijst om te lezen en blijft de kaart zoals hij was.
      menu: document.getElementById('hb-menu-lijst') ? _hbMenuReadDom(config.menu) : (config.menu || []),
    };
  },
  async stuur(payload) { await api.saveHerberg(payload); await _bewaarMeta('hb', 'herberg'); },
});

// ── Tweespalt / Gokkantoor ────────────────────────────────────────────────────

// ── Schulden ───────────────────────────────────────────────────────────────
// Het overzicht dat er niet was. Een schuld zat in een hoek van het gokhuis en
// niemand zag hem; een schuld die niemand ziet is geen verhaallijn. Hier staat
// wie er iets open heeft, bij wie, hoeveel hij leende en wat er nu staat.
// De drie brieven van de geldschieter, met hun onderwerp en de meegeleverde
// tekst. Die tekst staat ook op de server (die stuurt hem als het veld leeg
// blijft); hier staat hij zodat de Sjabloon-knop iets in te vullen heeft.
const _WOEK_BRIEVEN = [
  { k: 'brief1', label: 'De herinnering (trap 1)', titel: 'Een herinnering',
    plaats: 'Je staat bij mij in het krijt voor {bedrag}.…',
    sjabloon: 'Je staat bij mij in het krijt voor {bedrag}.\n\n{waarvoor}Ik heb geduld gehad. Dat is op.\n\nKom langs, of ik kom langs.' },
  { k: 'brief2', label: 'Wat ik meenam (trap 2)', titel: 'Wat ik meenam',
    plaats: 'Ik heb {voorwerp} meegenomen uit de spullen van {van}.…',
    sjabloon: 'Ik heb {voorwerp} meegenomen uit de spullen van {van}.\n\nNiet uit kwaadheid — uit boekhouding. {wie} staat bij mij in het krijt voor {bedrag}, en ik word moe van wachten.\n\nHet komt terug zodra er betaald is. Wie dat doet, is jullie zaak.' },
  { k: 'brief3', label: 'De laatste (trap 3)', titel: 'De laatste',
    plaats: '{wie} komt langs. Hij is minder geduldig dan ik.…',
    sjabloon: 'Ik heb geschreven. Ik heb iets meegenomen. Je hebt niet betaald.\n\n{wie} komt langs. Hij is minder geduldig dan ik, en hij leest niet.\n\nJe weet waar ik zit.' },
];

async function _renderSchulden() {
  const el = _tabEl('woekeraar');
  if (!el) return;
  el.innerHTML = _dmLoading();

  let data, personages = [], locaties = [], encounters = [];
  try {
    [data, personages, locaties, encounters] = await Promise.all([
      api.get('/schulden'),
      api.listEntities('personages').catch(() => []),
      api.listEntities('locaties').catch(() => []),
      api.listEncounters().catch(() => []),
    ]);
  } catch (err) {
    el.innerHTML = `<div class="dm-feature-section"><p style="color:var(--color-seal)">${esc(err.message)}</p></div>`;
    return;
  }
  const meta = window.app?.state?.meta || {};
  const cfg = meta.woekeraar || {};
  const facties = meta.facties || [];
  const rijen = data.schulden || [];
  const geld = (cl) => window.formatCl?.(cl) ?? `${cl} cl`;

  const rij = (r) => {
    const st = r.stand || {};
    const gegroeid = st.huidigVerschuldigdCl > r.hoofdsomCl;
    return `
      <div class="dm-schuld${r.wees ? ' dm-schuld--wees' : ''}">
        <div class="dm-schuld-wie">
          <strong>${esc(r.spelerNaam || '(onbekend personage)')}</strong>
          <span>bij ${esc(r.schuldeiser?.naam || 'onbekend')}${r.waarvoor ? ` · ${esc(r.waarvoor)}` : ''}</span>
        </div>
        <div class="dm-schuld-cijfers">
          <div><span class="dm-schuld-label">Geleend</span><b>${geld(r.hoofdsomCl)}</b></div>
          <div><span class="dm-schuld-label">Staat nu</span>
            <b class="${gegroeid ? 'dm-schuld-op' : ''}">${geld(st.huidigVerschuldigdCl ?? r.hoofdsomCl)}</b></div>
          <div><span class="dm-schuld-label">Nachten</span><b>${st.rusten ?? 0}</b></div>
          <div><span class="dm-schuld-label">Rente</span><b>${r.rentePerRust}%</b></div>
        </div>
        ${r.ontspannen ? `<p class="dm-hint">${icon('shield')} <strong>${esc(r.ontspannen.naam)}</strong> heeft een woordje gedaan: de rente staat stil zolang het aanzien hoog genoeg blijft. Hij betaalt alleen de hoofdsom.</p>` : ''}
        ${st.afgetopt && !r.ontspannen ? `<p class="dm-hint dm-schuld-op">Het plafond is bereikt — hij telt niet verder en komt het halen.</p>` : ''}
        ${r.trap ? `<p class="dm-hint dm-schuld-trap">${icon('alert-triangle')} Trap ${r.trap} van 3 — ${['', 'de brief is bezorgd', 'er is onderpand gevraagd', 'hij staat voor de deur'][r.trap]}.${r.onderpand ? ` Hij nam <strong>${esc(r.onderpand.naam)}</strong> mee.` : ''}</p>` : ''}
        <div class="dm-schuld-knoppen">
          ${r.wees ? '' : `<button class="dm-btn dm-btn-sm ${r.opgeeist ? 'dm-btn-primary' : 'dm-btn-ghost'}" onclick="window.dmPanel.schuldOpeisen('${escArg(r.id)}')"
            title="Zonder dit wacht hij tot het plafond bereikt is">${icon('alert-triangle')} ${r.opgeeist ? 'Opgeëist' : 'Opeisen'}</button>`}
          ${r.trap === 3 && cfg.encounterId ? `<button class="dm-btn dm-btn-sm dm-btn-primary"
            onclick="window.dmPanel.schuldGevecht('${escArg(cfg.encounterId)}')"
            title="Start het gevecht dat je bij deze dienst koppelde">${icon('crossed-swords')} Hij staat voor de deur</button>` : ''}
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.schuldWeg('${escArg(r.id)}','${escArg(r.spelerNaam || 'dit personage')}')">
            ${icon('x')} ${r.wees ? 'Opruimen' : 'Kwijtschelden'}</button>
        </div>
      </div>`;
  };

  const wezen = rijen.filter(r => r.wees);
  const lopend = rijen.filter(r => !r.wees);
  const ontspan = Array.isArray(cfg.ontspanBij) ? cfg.ontspanBij : [];

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'woek', config: { ...cfg, imageId: cfg.entityId },
        personages, locaties,
        naamVoorbeeld: 'De geldschieter',
        groetVoorbeeld: 'Ga zitten. Vertel eens waar het over gaat.',
      })}

      ${_dienstSectieKop('coins', 'Wat hij vraagt', 'dm_woekeraar_voorwaarden')}
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-max">Hoogste bedrag dat hij uitleent</label>
        ${_bedragVeldHtml('woek-max', _clNaarMunten(cfg.maxLeenCl ?? 10000), {})}
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-rente">Rente per lange rust (%)</label>
        <input id="woek-rente" class="dm-input dm-input--sm" type="number" min="0" max="500"
          value="${esc(cfg.rentePerRust ?? 30)}" style="max-width:100px">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-max-factor">Plafond (× de hoofdsom)</label>
        <input id="woek-max-factor" class="dm-input dm-input--sm" type="number" min="1" max="50"
          value="${esc(cfg.maxFactor ?? 5)}" style="max-width:100px">
      </div>
      ${_dienstSectieKop('alert-triangle', 'Als er niet betaald wordt', 'dm_woekeraar_escalatie')}
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="woek-escalatie"${cfg.escalatie ? ' checked' : ''}>
          <span>Laat een schuld escaleren</span>
        </label>
      </div>
      <!-- Wie hij stuurt stond als vaste naam in de route, en die naam was van
           Grisburgh. Hier zet je hem; laat je het leeg, dan komt er iemand
           langs zonder naam — dreigender, en in elke campagne waar. -->
      <!-- Zoeken in plaats van blind typen, zoals overal waar je in de
           meesterkamer een kaartje aanwijst: je typt en de namen die je al hebt
           komen eronder. Een naam die hier niet tussen staat mag ook — het is
           een naam in een brief, geen koppeling. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-handlanger">Wie hij stuurt</label>
        <input id="woek-handlanger" class="dm-input" maxlength="80" list="woek-handlanger-dl"
          autocomplete="off" value="${esc(cfg.handlanger || '')}"
          placeholder="Zoek een personage — of laat leeg voor iemand zonder naam"
          style="max-width:340px">
        <datalist id="woek-handlanger-dl">${(personages || [])
          .map(p => `<option value="${esc(p.name || '')}">${esc(p.data?.role || '')}</option>`).join('')}</datalist>
      </div>
      <!-- Het gevecht bij de laatste trap. Dit veld werd wél opgeslagen en
           nergens gelezen: de hulptekst beloofde "het gevecht koppel je als
           encounter" en er was geen plek om dat te doen. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-encounter">Het gevecht bij het bezoek</label>
        <select id="woek-encounter" class="dm-select" style="max-width:300px">
          <option value="">— geen —</option>
          ${(encounters || []).map(e => `<option value="${esc(e.id)}"${cfg.encounterId === e.id ? ' selected' : ''}>${esc(e.name || e.naam || e.id)}</option>`).join('')}
        </select>
      </div>

      ${_dienstSectieKop('mail', 'Wat hij schrijft', 'dm_woekeraar_brieven')}
      <!-- Zelfde opzet als een factiebrief: een onderwerp, een handschrift en
           de inhoud, met een knop die het meegeleverde sjabloon invult zodat je
           kunt bijschaven in plaats van met een leeg vel te beginnen. Het
           handschrift geldt voor alle drie — het is dezelfde hand. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="woek-briefstijl">Handschrift</label>
        <select id="woek-briefstijl" class="dm-select" style="max-width:340px">
          ${(window.BRIEF_STIJLEN || [{ value: '', label: 'Standaard' }])
            .map(b => `<option value="${esc(b.value)}"${(cfg.briefstijl || '') === b.value ? ' selected' : ''}>${esc(b.value ? b.label : 'Standaard — oud handschrift')}</option>`).join('')}
        </select>
      </div>
      ${_WOEK_BRIEVEN.map(b => `
        <div class="dm-brief-blok">
          <div class="dm-form-row">
            <label class="dm-form-label" for="woek-${b.k}-titel">${esc(b.label)}</label>
            <input id="woek-${b.k}-titel" class="dm-input" maxlength="80"
              placeholder="${esc(b.titel)}" value="${esc(cfg[b.k + 'Titel'] || '')}" style="max-width:260px">
            <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.woekSjabloon('${b.k}')"
              title="De meegeleverde tekst invullen">${icon('refresh-cw')} Sjabloon</button>
          </div>
          <textarea id="woek-${b.k}" class="dm-input" rows="4" maxlength="2000"
            style="font-family:'IM Fell English',serif"
            placeholder="${esc(b.plaats)}">${esc(cfg[b.k] || '')}</textarea>
        </div>`).join('')}

      ${_dienstSectieKop('shield', 'Wie hem kan stoppen', 'dm_woekeraar_ontspan')}
      <div id="woek-ontspan">
        ${facties.length ? facties.map(f => {
          const gekozen = ontspan.find(o => o.factieId === f.id);
          // De drempel hoort bij de factie ernaast, niet onder de volgende.
          // `margin-left:auto` duwde het label naar de rand en het veld
          // daarachter viel om naar de volgende regel — en stond dan onder de
          // verkeerde naam.
          return `<div class="dm-woek-ontspan-rij">
            <label class="dm-form-checkbox">
              <input type="checkbox" class="woek-ontspan-vink" value="${esc(f.id)}"${gekozen ? ' checked' : ''}>
              <span>${esc(f.naam || f.id)}</span>
            </label>
            <span class="dm-woek-ontspan-drempel">
              <label class="dm-form-label" for="woek-renown-${esc(f.id)}">vanaf renown</label>
              <input type="number" id="woek-renown-${esc(f.id)}" class="dm-input dm-input--sm woek-ontspan-renown"
                data-factie="${esc(f.id)}" min="0" max="999" value="${esc(gekozen?.renown ?? 10)}">
            </span>
          </div>`;
        }).join('') : '<p class="dm-hint">Deze campagne heeft nog geen facties. Zet de module <em>Facties</em> aan en maak er een; dan kun je hier kiezen wie gezag heeft.</p>'}
      </div>

      ${_bewaarMerk('woekeraar')}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">Openstaande schulden<span class="dm-sectie-hulp">${helpBtn('dm_woekeraar_register')}</span></div>
      ${lopend.length ? lopend.map(rij).join('') : '<p class="dm-hint">Niemand heeft iets openstaan.</p>'}
    </div>
    ${wezen.length ? `
    <div class="dm-feature-section">
      <div class="dm-section-label">Zonder eigenaar</div>
      <p class="dm-hint">Schulden op naam van een personage dat niet meer bestaat. Laat ze niet slepen: ze tellen door en niemand kan ze afbetalen.</p>
      ${wezen.map(rij).join('')}
    </div>` : ''}`;
}

_bewaar.registreer('woekeraar', {
  lees() {
    const kop = _dienstKopLees('woek');
    const cfg = window.app?.state?.meta?.woekeraar || {};
    const munten = _bedragLeesMunten('woek-max');
    const ontspanBij = [...document.querySelectorAll('.woek-ontspan-vink')]
      .filter(c => c.checked)
      .map(c => ({
        factieId: c.value,
        renown: parseInt(document.querySelector(`.woek-ontspan-renown[data-factie="${c.value}"]`)?.value) || 0,
      }));
    return {
      naam: kop.naam, entityId: kop.imageId || null, locatieId: kop.locatieId || null,
      groetTafelId: kop.groetTafelId || '',
      backdropId: _dienstBackdropUit('woek', cfg),
      maxLeenCl: munten ? (munten.fl * 100 + munten.kn * 10 + munten.cl) : undefined,
      rentePerRust: parseInt(document.getElementById('woek-rente')?.value),
      maxFactor: parseInt(document.getElementById('woek-max-factor')?.value),
      escalatie: !!document.getElementById('woek-escalatie')?.checked,
      handlanger: document.getElementById('woek-handlanger')?.value.trim() || '',
      encounterId: document.getElementById('woek-encounter')?.value || '',
      briefstijl: document.getElementById('woek-briefstijl')?.value || '',
      brief1: document.getElementById('woek-brief1')?.value || '',
      brief2: document.getElementById('woek-brief2')?.value || '',
      brief3: document.getElementById('woek-brief3')?.value || '',
      brief1Titel: document.getElementById('woek-brief1-titel')?.value || '',
      brief2Titel: document.getElementById('woek-brief2-titel')?.value || '',
      brief3Titel: document.getElementById('woek-brief3-titel')?.value || '',
      ontspanBij,
    };
  },
  async stuur(payload) { await api.put('/meta/woekeraar', payload); await _bewaarMeta('woek', 'woekeraar'); },
});

async function _renderTweespaltDM() {
  const el = _tabEl('tweespalt');
  if (!el) return;
  el.innerHTML = _dmLoading();

  let data;
  try { data = await api.getTweespalt(); } catch (err) {
    el.innerHTML = `<div class="dm-feature-section"><p style="color:var(--color-seal)">${esc(err.message)}</p></div>`;
    return;
  }

  const { events = [], config: tsConfig = {}, arena = [], arenaSignups = [] } = data;
  _tsArena = Array.isArray(arena) ? arena.map((b, i) => ({ ...b, id: b.id || `bout_oud_${i}` })) : [];

  const formatCl = window.formatCl;

  function renderDMEvent(evt) {
    const isAfgerond = evt.status === 'afgerond';
    const winnaarOptie = isAfgerond ? evt.opties.find(o => o.id === evt.uitkomst) : null;
    const aantalInzetten = Object.keys(evt.inzetten || {}).length;
    const sluitLabel = evt.sluitTijd
      ? new Date(evt.sluitTijd).toLocaleString('nl-NL')
      : '—';

    return `
      <div class="dm-feature-section" style="border:1px solid rgba(196,168,122,0.3);margin-bottom:10px;padding:10px">
        <div class="dm-feature-row" style="justify-content:space-between;align-items:flex-start">
          <div>
            <strong>${esc(evt.naam)}</strong>
            <span style="margin-left:8px;font-size:11px;opacity:.6">${icon('dice')} ${esc(evt.soort || 'Weddenschap')}</span>
            ${isAfgerond ? '<span style="margin-left:6px;font-size:11px;color:var(--color-gold)">✓ Afgerond</span>' : ''}
          </div>
          <button class="dm-btn dm-btn-sm dm-btn-danger-sm" onclick="window._tsDmVerwijder('${escArg(evt.id)}')">${icon('x')}</button>
        </div>
        <div style="font-size:11px;opacity:.65;margin:4px 0">
          Modus: ${evt.uitkomstModus === 'dm' ? 'DM bepaalt' : `Automatisch — sluit ${sluitLabel}`} ·
          Inzetten: ${aantalInzetten}
        </div>
        <div style="margin:6px 0">
          ${evt.opties.map(o => `
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px">
              <span style="flex:1">${esc(o.naam)}</span>
              <span style="font-size:11px;opacity:.7">${o.kans}% · ×${o.payout + 1}</span>
              ${isAfgerond
                ? (o.id === evt.uitkomst ? '<span style="color:var(--color-gold)">★ Winnaar</span>' : '')
                : evt.uitkomstModus === 'dm'
                  ? `<button class="dm-btn dm-btn-sm" onclick="window._tsDmUitslag('${escArg(evt.id)}','${escArg(o.id)}')" style="font-size:10px" title="Laat winnen">★</button>`
                  : ''}
            </div>`).join('')}
        </div>
        ${!isAfgerond && evt.uitkomstModus === 'auto'
          ? `<button class="dm-btn dm-btn-sm" onclick="window._tsDmUitslag('${escArg(evt.id)}')" title="Nu afronden">${icon('zap')}</button>`
          : ''}
        ${evt.inzetten && Object.keys(evt.inzetten).length
          ? `<div class="ts-inzetten">
              ${Object.entries(evt.inzetten).map(([cid, inz]) => {
                const optNaam = evt.opties.find(o => o.id === inz.optieId)?.naam || '?';
                // Wie er inzet hoort met gezicht en naam op het scherm; er stond
                // een afgekapt id, en daar herken je niemand aan.
                const speler = tsPersonages.find(p => p.id === cid);
                const won = isAfgerond && inz.optieId === evt.uitkomst;
                return `<div class="ts-inzet${isAfgerond ? (won ? ' ts-inzet--won' : ' ts-inzet--verloor') : ''}">
                  <img class="ts-inzet-portret" src="${api.thumbUrl(cid)}" alt=""
                    onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ts-inzet-portret ts-inzet-portret--leeg'}))">
                  <span class="ts-inzet-naam">${esc(speler?.name || 'Speler')}</span>
                  <span class="ts-inzet-optie">${esc(optNaam)}</span>
                  <span class="ts-inzet-bedrag">${formatCl(inz.bedragCl)}</span>
                  ${isAfgerond ? `<span class="ts-inzet-merk">${won ? icon('check') : icon('x')}</span>` : ''}
                </div>`;
              }).join('')}
             </div>` : ''}
      </div>`;
  }

  const lopend   = events.filter(e => e.status !== 'afgerond');
  const afgerond = events.filter(e => e.status === 'afgerond');

  let tsPersonages = [], tsLocaties = [];
  try { _tsEncounters = await api.listEncounters(); } catch { _tsEncounters = []; }
  try { tsPersonages = await api.listEntities('personages'); } catch {}
  try { tsLocaties   = await api.listEntities('locaties');   } catch {}
  const tsAlleEntiteiten = [...tsPersonages, ...tsLocaties];

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'ts', config: tsConfig,
        personages: tsPersonages, locaties: tsLocaties,
        naamVoorbeeld: 'Het gokhuis',
        groetVoorbeeld: `Welkom bij ${tsConfig.naam || 'het gokhuis'}, {naam}. Speel je mee?`,
      })}

      ${_dienstSectieKop('dice', 'Gokken', 'dm_gokhuis_beheer')}
      <!-- Wat loopt staat open, wat voorbij is zit in een uitklap. Ze stonden
           door elkaar in één lijst, dus een afgeronde weddenschap van vorige
           sessie duwde de lopende naar beneden. -->
      ${lopend.length
        ? lopend.map(renderDMEvent).join('')
        : `<p style="opacity:.5;font-size:13px">Er loopt niets.</p>`}
      ${afgerond.length ? `
        <details class="ts-afgerond-uitklap">
          <summary class="dm-form-label">${icon('check')} Afgelopen <span class="dm-hint">${afgerond.length}</span></summary>
          <div style="margin-top:6px">${afgerond.map(renderDMEvent).join('')}</div>
        </details>` : ''}

      <div class="dm-section-label" style="margin-top:14px">Nieuw event aanmaken<span class="dm-sectie-hulp">${helpBtn('dm_gokhuis_event')}</span></div>

      <!-- Was een keuzelijst met twee vaste types, maar die verschilden
           mechanisch in niets: dezelfde opties met kans en payout, dezelfde
           inzet en uitbetaling. En "Godenwedden" is Grisburghs fictie — een
           tweede DM wedt op een hanenren. Dus een vrij label, met wat er hier
           gespeeld wordt als suggestie. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="ts-soort">Soort</label>
        <input id="ts-soort" class="dm-input" list="ts-soort-dl" placeholder="Gevecht">
        <datalist id="ts-soort-dl">
          <option value="Gevecht"></option>
          <option value="Godenwedden"></option>
          <option value="Race"></option>
          <option value="Steekspel"></option>
        </datalist>
      </div>

      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input id="ts-naam" class="dm-input" placeholder="bv. de kampioen vs. de uitdager">
      </div>

      <div class="dm-form-row" id="ts-modus-row">
        <label class="dm-form-label">Uitkomst</label>
        <select id="ts-modus" class="dm-select" onchange="window._tsToonModusVelden()">
          <option value="auto">Valt na de volgende lange rust</option>
          <option value="dm">Jij bepaalt de winnaar</option>
        </select>
      </div>


      <div class="dm-section-label" style="margin-top:10px;font-size:11px">Opties (min. 2)</div>
      <div id="ts-opties-lijst"></div>
      <button class="dm-btn dm-btn-ghost" onclick="window._tsAddOptie()" title="Optie toevoegen" style="margin-top:4px">+</button>

      <div id="ts-dm-winnaar-row" class="dm-form-row hidden">
        <label class="dm-form-label">Winnende optie</label>
        <select id="ts-dm-winnaar" class="dm-select"></select>
      </div>

      <div class="dm-form-row" style="margin-top:12px">
        <button class="dm-btn dm-btn-primary" onclick="window._tsDmOpslaan()" title="Event aanmaken">${icon('save')}</button>
      </div>

      ${window._deelAan?.('gokhuis-arena') === false ? _deelUitHtml('Strijdperk') : `
        ${_dienstSectieKop('crossed-swords', 'Strijdperk', 'dm_gokhuis_partijen')}
        <div id="ts-arena-lijst"></div>
        <div class="dm-form-row">
          <button class="dm-btn dm-btn-ghost" onclick="window._tsArenaAdd()" title="Partij toevoegen">${icon('plus')} Partij</button>
        </div>`}

      ${_bewaarMerk('tweespalt')}
    </div>

    ${arenaSignups.length && window._deelAan?.('gokhuis-arena') !== false ? `
    <div class="dm-feature-section" style="margin-top:14px">
      <div class="dm-section-label" style="display:flex;align-items:center;gap:6px">${icon('swords')} Strijdperk — inschrijvingen<span class="dm-sectie-hulp">${helpBtn('dm_gokhuis_inschrijvingen')}</span></div>
      ${arenaSignups.map(s => `
        <div class="dm-feature-section" style="border:1px solid rgba(196,168,122,0.3);margin-bottom:8px;padding:10px">
          <div><strong>${esc(s.doorNaam || s.doorId?.slice(0,8) || 'Speler')}</strong> → ${esc(s.boutNaam)}${s.tegenstander ? ` <span style="opacity:.65">tegen ${esc(s.tegenstander)}</span>` : ''}</div>
          <div style="font-size:11px;opacity:.7;margin:3px 0 8px">Prijs bij winst: ${esc(s.prijs || '—')}${s.inzet ? ` · inleg betaald: ${esc(s.inzet)}` : ''}</div>
          <div class="dm-feature-row" style="gap:6px">
            <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._tsArenaUitslag('${escArg(s.id)}','overwinning')" title="Overwinning — betaal prijzengeld uit">${icon('coins')} Overwinning</button>
            <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._tsArenaUitslag('${escArg(s.id)}','nederlaag')" title="Nederlaag">Nederlaag</button>
          </div>
        </div>`).join('')}
    </div>` : ''}

    </div>`;

  window._tsAddOptie();
  window._tsAddOptie();
  window._tsToonModusVelden();
  _tsRenderArenaLijst();
};

// ── Strijdperk (arena) — DM-editor ──
let _tsArena = [];
let _tsEncounters = [];

// Een partij in het strijdperk start het gevecht dat eraan hangt. Zelfde weg als
// een regiestap: encounter starten, gevecht openen, overlay tonen.
window._tsArenaStart = async (encounterId) => {
  try {
    await api.startEncounter(encounterId);
    const combat = await api.startCombat();
    _combat = combat;
    _combatLoaded = true;
    _renderCombatOverlay(combat);
  } catch (e) { alert('Gevecht starten mislukt: ' + e.message); }
};

function _tsRenderArenaLijst() {
  const el = document.getElementById('ts-arena-lijst');
  if (!el) return;
  el.innerHTML = _tsArena.length === 0
    ? `<p class="dm-hint" style="padding:4px 0">Nog geen partijen.</p>`
    : _tsArena.map((b, i) => `
      <div class="hb-menu-item" data-id="${esc(b.id || '')}">
        <div class="hb-menu-item-top">
          <input class="dm-input dm-input-sm ts-arena-naam" value="${esc(b.naam || '')}" placeholder="Naam (bv. De Bronzen Beker)">
          <button class="dm-btn dm-btn-icon dm-btn-danger dm-btn-sm" onclick="window._tsArenaRemove(${i})" title="Verwijderen">${icon('trash')}</button>
        </div>
        <input class="dm-input dm-input-sm ts-arena-tegen" value="${esc(b.tegenstander || '')}" placeholder="Tegenstander (bv. Grol de Verpletteraar)">
        <input class="dm-input dm-input-sm ts-arena-desc" value="${esc(b.beschrijving || '')}" placeholder="Sfeerbeschrijving van de partij">
        <div class="hb-menu-item-effect">
          <label class="dm-form-label" style="min-width:auto">Inleg</label>
          <input class="dm-input dm-input-sm ts-arena-inzet" value="${esc(b.inzet || '')}" placeholder="bv. 5 fl (optioneel)" style="max-width:130px">
          <label class="dm-form-label" style="min-width:auto">Prijs</label>
          <input class="dm-input dm-input-sm ts-arena-prijs" value="${esc(b.prijs || '')}" placeholder="bv. 50 fl">
        </div>
        <!-- Een partij in het strijdperk ís een gevecht, dus hoort er een
             encounter aan te hangen: dan zet je hem met één knop op tafel in
             plaats van de tegenstander ter plekke bij elkaar te zoeken. Loot en
             XP komen dan ook gewoon uit die encounter. -->
        <div class="hb-menu-item-effect">
          <label class="dm-form-label" style="min-width:auto">Gevecht</label>
          <select class="dm-select dm-input-sm ts-arena-encounter" style="flex:1;min-width:0">
            <option value="">— nog geen encounter —</option>
            ${(_tsEncounters || []).map(e => `<option value="${esc(e.id)}"${b.encounterId === e.id ? ' selected' : ''}>${esc(e.name || e.id)}</option>`).join('')}
          </select>
          ${b.encounterId ? `<button class="dm-btn dm-btn-ghost dm-btn-sm" title="Nu starten"
            onclick="window._tsArenaStart('${escArg(b.encounterId)}')">${icon('swords')} Starten</button>` : ''}
        </div>
        <label class="dm-hint" style="display:flex;align-items:center;gap:7px;margin-top:2px;cursor:pointer">
          <input type="checkbox" class="ts-arena-verborgen" ${b.verborgen ? 'checked' : ''}>
          Verborgen eindbaas — verschijnt pas nadat alle andere partijen verslagen zijn
        </label>
      </div>`).join('');
}

function _tsArenaReadDom() {
  return [...document.querySelectorAll('#ts-arena-lijst .hb-menu-item')].map(row => ({
    id: row.dataset.id || ('bout_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
    naam: naamOfOud(row.querySelector('.ts-arena-naam')?.value, row.dataset.id, window.app?.state?.meta?.tweespalt?.arena),
    tegenstander: row.querySelector('.ts-arena-tegen')?.value.trim() || '',
    beschrijving: row.querySelector('.ts-arena-desc')?.value.trim() || '',
    inzet: row.querySelector('.ts-arena-inzet')?.value.trim() || '',
    prijs: row.querySelector('.ts-arena-prijs')?.value.trim() || '',
    encounterId: row.querySelector('.ts-arena-encounter')?.value || '',
    verborgen: row.querySelector('.ts-arena-verborgen')?.checked || false,
  })).filter(b => b.naam);
}

window._tsArenaAdd = () => {
  _tsArena = _tsArenaReadDom();
  _tsArena.push({ id: 'bout_' + Date.now().toString(36), naam: '', tegenstander: '', beschrijving: '', inzet: '', prijs: '', encounterId: '', verborgen: false });
  _tsRenderArenaLijst();
};

window._tsArenaRemove = (idx) => {
  const rij = document.querySelectorAll('#ts-arena-lijst .hb-menu-item')[idx];
  const naam = rij?.querySelector('.ts-arena-naam')?.value.trim();
  if (naam && !confirm(`"${naam}" uit het strijdperk halen?`)) return;
  rij?.remove();
  _tsArena = _tsArenaReadDom();
  _tsRenderArenaLijst();
  _bewaarRaak('tweespalt');
};

// Een praatje aftekenen. Bij akkoord wordt het een roddel op het kaartje van
// het doelwit — en soms slaat het terug; de server rolt daarvoor.
window._geruchtBesluit = async (id, akkoord) => {
  const tekst = document.getElementById(`ger-${id}`)?.value.trim() || '';
  if (akkoord && tekst.length < 8) { alert('Schrijf het praatje dat rond moet gaan.'); return; }
  if (!akkoord && !confirm('Weigeren? De speler krijgt zijn geld terug.')) return;
  try {
    const r = await api.gockGeruchtBesluit(id, { akkoord, tekst });
    if (akkoord) {
      _showToast(r.status === 'teruggeslagen'
        ? `${icon('venetian-mask')} Het praatje is naar de bron herleid — het staat nu op hén.`
        : `${icon('venetian-mask')} Het praatje loopt.`);
    }
  } catch (e) { alert('Mislukt: ' + e.message); }
  _renderVerzoeken(); _verzoekenTeller();
};

window._tsArenaUitslag = async (signupId, uitkomst) => {
  const winst = uitkomst === 'overwinning';
  if (!confirm(winst ? 'Overwinning bevestigen? Het prijzengeld wordt uitbetaald aan de speler.' : 'Nederlaag registreren voor deze speler?')) return;
  try {
    await api.post(`/tweespalt/arena/signup/${signupId}/uitslag`, { uitkomst });
    // Hij staat op twee plekken: in het gokhuis en bij Verzoeken. Ververs wat
    // er openstaat, niet alleen waar je toevallig op klikte.
    if (_activeTab === 'verzoeken') { _renderVerzoeken(); _verzoekenTeller(); }
    else { await _renderTweespaltDM(); _verzoekenTeller(); }
  } catch (err) { alert('Fout: ' + err.message); }
};

let _tsOptieCount = 0;

window._tsAddOptie = () => {
  _tsOptieCount++;
  const lijst = document.getElementById('ts-opties-lijst');
  if (!lijst) return;
  const id = _tsOptieCount;
  const row = document.createElement('div');
  row.className = 'dm-feature-row';
  row.id = `ts-optie-row-${id}`;
  row.style.cssText = 'gap:6px;align-items:center;margin-bottom:4px';
  row.innerHTML = `
    <input class="dm-input ts-opt-naam" placeholder="Naam" style="flex:2">
    <input class="dm-input ts-opt-kans" type="number" min="0" max="100" placeholder="%" style="width:52px" title="Kans in %">
    <input class="dm-input ts-opt-payout" type="number" min="1" placeholder="×" style="width:48px" title="Uitbetaling (bijv. 4 = 4:1)">
    <button class="dm-btn dm-btn-sm dm-btn-danger-sm" onclick="document.getElementById('ts-optie-row-${id}').remove();window._tsUpdateWinnaarSelect()">${icon('x')}</button>`;
  lijst.appendChild(row);
  row.querySelectorAll('input').forEach(i => i.addEventListener('input', window._tsUpdateWinnaarSelect));
  window._tsUpdateWinnaarSelect();
};

window._tsUpdateWinnaarSelect = () => {
  const sel = document.getElementById('ts-dm-winnaar');
  if (!sel) return;
  const prev = sel.value;
  const namen = [...document.querySelectorAll('.ts-opt-naam')].map(i => i.value.trim()).filter(Boolean);
  sel.innerHTML = namen.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
  if (prev) sel.value = prev;
};

window._tsToonModusVelden = () => {
  const modus = document.getElementById('ts-modus')?.value;
  const winnaarRow = document.getElementById('ts-dm-winnaar-row');
  if (winnaarRow) winnaarRow.classList.toggle('hidden', modus !== 'dm');
};

window._tsDmOpslaan = async () => {
  const naam  = document.getElementById('ts-naam')?.value.trim();
  const soort = document.getElementById('ts-soort')?.value.trim();
  const modus = document.getElementById('ts-modus')?.value || 'auto';

  const optieRijen = document.querySelectorAll('#ts-opties-lijst > .dm-feature-row');
  const opties = [...optieRijen].map(row => ({
    naam:   row.querySelector('.ts-opt-naam')?.value.trim() || '',
    kans:   parseFloat(row.querySelector('.ts-opt-kans')?.value) || 0,
    payout: parseFloat(row.querySelector('.ts-opt-payout')?.value) || 1,
  })).filter(o => o.naam);

  if (!naam) { alert('Geef een naam op.'); return; }
  if (opties.length < 2) { alert('Voeg minimaal 2 opties toe.'); return; }
  // De kansen zijn de verdeling van één uitkomst. Telden ze op tot 90, dan viel
  // er tien procent van de tijd niets en zag niemand dat. De server weigert het
  // ook, maar hier weet je het voor je klikt.
  const som = opties.reduce((n, o) => n + o.kans, 0);
  if (Math.round(som) !== 100) {
    alert(`De kansen tellen op tot ${Math.round(som)}%. Dat moet 100% zijn.`);
    return;
  }

  let uitkomst = null;
  if (modus === 'dm') {
    const sel = document.getElementById('ts-dm-winnaar');
    const idx = parseInt(sel?.value);
    uitkomst = isNaN(idx) ? null : String(idx);
  }

  try {
    await api.createTweespaltEvent({ naam, soort, uitkomstModus: modus, uitkomst, opties });
    _tsOptieCount = 0;
    await _renderTweespaltDM();
  } catch (err) { alert('Fout: ' + err.message); }
};

window._tsDmUitslag = async (eventId, optieId) => {
  try {
    await api.uitslagTweespalt(eventId, optieId ? { uitkomst: optieId } : {});
    await _renderTweespaltDM();
  } catch (err) { alert('Fout: ' + err.message); }
};

window._tsDmVerwijder = async (eventId) => {
  if (!confirm('Event verwijderen? Inzetten worden teruggestort.')) return;
  try {
    await api.deleteTweespaltEvent(eventId);
    await _renderTweespaltDM();
  } catch (err) { alert('Fout: ' + err.message); }
};

_bewaar.registreer('tweespalt', {
  lees() {
    const config = window.app?.state?.meta?.tweespalt || {};
    const kop = _dienstKopLees('ts');
    return {
      ...kop, naam: kop.naam || 'Het gokhuis',
      backdropId: _dienstBackdropUit('ts', config),
      // Staat het strijdperk uit, dan blijven de partijen zoals ze waren.
      ...(document.getElementById('ts-arena-lijst') ? { arena: _tsArenaReadDom() } : {}),
    };
  },
  async stuur(payload) { await api.saveTweespaltConfig(payload); await _bewaarMeta('ts', 'tweespalt'); },
});

// ── De Gock ───────────────────────────────────────────────────────────────────

async function _renderGockSettings() {
  const el = _tabEl('gock');
  if (!el) return;
  el.innerHTML = _dmLoading();

  const meta = window.app?.state?.meta || {};
  const config = meta.gock || {};
  const prijs = config.prijs || { fl: 50 };

  let personages = [], gockLocaties = [];
  try { personages  = await api.listEntities('personages'); } catch {}
  try { gockLocaties = await api.listEntities('locaties');  } catch {}
  const gockAlleEntiteiten = [...personages, ...gockLocaties];

  const tidbitsWaarde = (config.tidbits || []).join('\n');

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'gock', config,
        personages, locaties: gockLocaties,
        naamVoorbeeld: 'De detective',
        groetVoorbeeld: `${config.naam || 'De detective'} kijkt op van zijn bureau en trekt een wenkbrauw op.`,
      })}

      ${_bedragVeldHtml('gock-prijs', prijs, { label: 'Prijs van een onderzoek' })}

      ${_tafelVeldHtml({
        id: 'gock-tidbittafel', label: 'Weetjes (tafel)',
        gekozen: config.tidbitTafelId || '', leeg: '— Standaardweetjes —',
        nieuw: 'window._gockTidbitTafelNieuw()', bewerk: 'window._gockTidbitTafelBewerk()',
      })}${tidbitsWaarde && !config.tidbitTafelId ? `
      <!-- Zelfde regel als bij de begroeting: dat een tafel een voorraad regels
           is staat in het boekje. Dit is een stand van zaken — er ligt nog een
           eigen lijst, en zonder deze melding zou je niet weten waar die zinnen
           vandaan komen. -->
      <span class="dm-hint" style="font-size:11px;display:block;margin:-4px 0 6px">
        <strong>Nu nog een eigen lijst:</strong> ${(config.tidbits || []).length} regel(s) — kies of maak een tafel om ze daarheen te verhuizen.
      </span>` : ''}
      ${_bewaarMerk('gock')}
    </div>`;
};

// Een tafel voor de weetjes: meteen aangemaakt, gekoppeld en geopend in het
// Tafels-tabblad — dezelfde weg als bij een begroeting.
window._gockTidbitTafelNieuw = async () => {
  const naam = window.app?.state?.meta?.gock?.naam || 'De detective';
  try {
    const tafel = await api.post('/tables', {
      name: `Weetjes — ${naam}`, type: 'simple',
      entries: (window.app?.state?.meta?.gock?.tidbits || [])
        .slice(0, 50)
        .map(t => String(t)) || ['{naam} heeft een schuld bij iemand die niet wacht.'],
    });
    _tables = await api.listTables().catch(() => _tables);
    const sel = document.getElementById('gock-tidbittafel');
    if (sel) { sel.innerHTML += `<option value="${esc(tafel.id)}" selected>${esc(tafel.name)}</option>`; sel.value = tafel.id; }
    window._gockTidbitTafelBewerk();
  } catch (e) { alert('Tafel maken mislukt: ' + e.message); }
};

window._gockTidbitTafelBewerk = () => {
  const id = document.getElementById('gock-tidbittafel')?.value;
  if (!id) { alert('Kies eerst een tafel, of maak er een.'); return; }
  _tafelTerugNaar = 'gock';
  window.dmPanel.switchTab('tafels');
  setTimeout(() => { try { window.dmPanel.tabelEdit(id); } catch {} }, 160);
};

_bewaar.registreer('gock', {
  lees() {
    const config = window.app?.state?.meta?.gock || {};
    const kop = _dienstKopLees('gock');
    return {
      ...kop, naam: kop.naam || 'De detective', prijs: _bedragLeesMunten('gock-prijs'),
      tidbitTafelId: document.getElementById('gock-tidbittafel')?.value || '',
      backdropId: _dienstBackdropUit('gock', config),
    };
  },
  async stuur(payload) { await api.saveGockConfig(payload); await _bewaarMeta('gock', 'gock'); },
});

// ── De Magizoöloog — DM-instellingen ──
// ── Markt ───────────────────────────────────────────────────────────────────
// Het enige dat hier in te stellen valt: welke gebieden op de Markt als filter
// staan. Waar een winkel ligt volgt al uit het veld **Gebied** op zijn
// locatiekaartje (dat naar een andere locatie wijst, dus er zit een keten in) —
// maar welke laag van die keten betekenis heeft, weet alleen de DM. Alle wijken
// van de stad als losse chip is zelden wat je wilt.
async function _renderMarktSettings() {
  const el = _tabEl('markt');
  if (!el) return;
  el.innerHTML = _dmLoading('Laden…');

  let data;
  try { data = await api.markt(); }
  catch (e) { el.innerHTML = `<div class="dm-feature-section"><div class="dm-hint">Laden mislukt: ${esc(e.message)}</div></div>`; return; }

  const beschikbaar = data.gebiedenBeschikbaar || [];
  const gekozen = Array.isArray(data.gebiedKeuze) ? data.gebiedKeuze : null;
  const perGebied = new Map();
  for (const w of (data.winkels || [])) for (const g of (w.gebieden || [])) {
    perGebied.set(g, (perGebied.get(g) || 0) + 1);
  }

  // Geen eigen kop: de tabbalk zegt al Markt, en het boekje hangt daar ook.
  // De uitleg die hier in twee alinea's stond, staat nu in die boekjes.
  const cfg = window.app?.state?.meta?.markt || {};
  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstSectieKop('', 'Algemeen', 'dm_markt')}
      <div class="dm-form-row">
        <label class="dm-form-label" for="markt-naam">Naam</label>
        <input id="markt-naam" class="dm-input" value="${esc(cfg.naam || '')}" placeholder="Markt"
          onchange="window._marktNaamOpslaan(this.value)">
      </div>

      ${_dienstSectieKop('store', 'Gebieden', 'dm_markt_gebieden')}
      <div class="dm-markt-gebieden">
        ${beschikbaar.length ? beschikbaar.map(g => `
          <label class="dm-markt-gebied">
            <input type="checkbox" value="${esc(g)}" ${gekozen && gekozen.includes(g) ? 'checked' : ''}>
            <span>${esc(g)}</span>
            <span class="dm-hint">${perGebied.get(g) || 0}&times;</span>
          </label>`).join('')
        : '<p class="dm-hint">Nog geen gebieden — vul het veld <em>Gebied</em> in op de locatiekaartjes van je winkels.</p>'}
      </div>
      <!-- Dicht: het is een afgeleide lijst die je zelden hoeft te lezen —
           je kijkt erin als een winkel níét op de Markt staat. De uitklap ís
           het kopje; er stond er ook nog een boven, en dan lees je twee keer
           hetzelfde woord onder elkaar. -->
      <div class="dm-markt-winkels-band">
        <details class="dm-markt-winkels-uitklap">
          <summary class="dm-markt-winkels-kop">
            <span class="dm-markt-winkels-titel">Winkels</span>
            <span class="dm-markt-winkels-n">${(data.winkels || []).length}</span>
          </summary>
        <div class="dm-markt-winkels">
          ${(data.winkels || []).length ? (data.winkels || []).map(w => `
            <div class="dm-markt-winkel">
              <button class="dm-markt-winkel-naam" title="Open het kaartje van ${esc(w.naam)}"
                onclick="window._openDetail('${escArg(w.soort || 'locaties')}','${escArg(w.id)}')">${esc(w.naam)}</button>
              <span class="dm-markt-winkel-gebied">${(w.gebieden || []).join(' \u203a ') || 'geen gebied ingevuld'}</span>
            </div>`).join('')
            : '<p class="dm-hint">Nog geen winkels — een locatie of verkoper met een voorraad komt hier vanzelf te staan.</p>'}
          </div>
        </details>
        <span class="dm-sectie-hulp">${helpBtn('dm_markt_winkels')}</span>
      </div>

      <!-- Eén sectie, dus één opslaanknop, en die hoort onderaan het blad —
           niet halverwege met een streep eronder. "Laat de app kiezen" zei
           niet wat het deed: het vinkt alles uit en bewaart dat, waarna de
           Markt zelf een zinnige laag kiest. -->
      <div class="dm-feature-row" style="margin-top:12px">
        <button class="dm-btn dm-btn-ghost" onclick="window.dmPanel.marktGebiedenLeeg()"
          title="Vinkt alles uit: de Markt kiest dan zelf welke gebieden als knop verschijnen">${icon('x')} Alles uit</button>
      </div>
      ${_bewaarMerk('markt')}
    </div>`;
}

// De Markt heet in de ene campagne Markt en in de andere De Handelsring. Er was
// geen veld om dat te zeggen; de andere diensten hadden dat allang.
window._marktNaamOpslaan = async (naam) => {
  try {
    await api.put('/meta/markt', { naam: (naam || '').trim() });
    const m = await api.meta();
    if (window.app?.state) window.app.state.meta = m;
    window.app?.applyAppMeta?.();
  } catch (e) { alert('Opslaan mislukt: ' + e.message); }
};

window.dmPanel = window.dmPanel || {};
_bewaar.registreer('markt', {
  lees: () => [..._tabEl('markt').querySelectorAll('.dm-markt-gebied input:checked')].map(i => i.value),
  stuur: (gekozen) => api.zetMarktGebieden(gekozen),
});
window.dmPanel.marktGebiedenLeeg = () => {
  _tabEl('markt').querySelectorAll('.dm-markt-gebied input').forEach(i => { i.checked = false; });
  _bewaarRaak('markt');
};

async function _renderMagizooSettings() {
  const el = _tabEl('magizoo');
  if (!el) return;
  el.innerHTML = _dmLoading();

  const meta = window.app?.state?.meta || {};
  const config = meta.magizoo || {};
  const prijs = config.prijs || { fl: 25 };
  const prijsVol = config.prijsVolledig || { fl: 60 };
  let aanbod = [];
  try { aanbod = (await api.getMagizoo()).aanbod || []; } catch {}

  let personages = [], locaties = [];
  try { personages = await api.listEntities('personages'); } catch {}
  try { locaties   = await api.listEntities('locaties');   } catch {}
  const alle = [...personages, ...locaties];

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'magizoo', config,
        personages, locaties,
        naamVoorbeeld: 'De Magizoöloog',
        groetVoorbeeld: 'Hij kijkt op van een kooi en veegt een inktvlek weg.',
      })}

      <div class="dm-feature-row" style="gap:6px">
        <div style="flex:1">${_bedragVeldHtml('magizoo-prijs', prijs, { label: 'Prijs per trede', klasse: 'dm-input dm-input-sm' })}</div>
        <div style="flex:1">${_bedragVeldHtml('magizoo-prijsvol', prijsVol, { label: 'Volledig ineens', klasse: 'dm-input dm-input-sm' })}</div>
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label">Wachttijd</label>
          <!-- Stond hier als een aantal minuten op de wandklok. Vijf echte
               minuten is aan tafel niets, en het hoort nergens bij in de
               fictie; sinds De Gock hangt een wachttijd aan de lange rust.
               De waarde blijft cooldownMinuten (5 of 0), zodat er niets te
               migreren valt. -->
          <select id="magizoo-cooldown" class="dm-select dm-input-sm">
            <option value="5"${(config.cooldownMinuten ?? 5) !== 0 ? ' selected' : ''}>Eén onderzoek per lange rust</option>
            <option value="0"${(config.cooldownMinuten ?? 5) === 0 ? ' selected' : ''}>Geen wachttijd</option>
          </select>
        </div>
      </div>


      ${window._deelAan?.('magizoo-adoptie') === false ? _deelUitHtml('Adoptie') : `
        ${_dienstSectieKop('paw-print', 'Adoptie', 'dm_magizoo_adoptie')}
        ${(aanbod.length ? `
          <div class="magizoo-aanbod">
            ${aanbod.map(d => `
              <div class="magizoo-dier${d.overleden ? ' magizoo-dier--weg' : ''}">
                <img class="magizoo-dier-portret" src="${api.thumbUrl(d.id)}" alt=""
                  onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'magizoo-dier-portret magizoo-dier-portret--leeg'}))">
                <button type="button" class="dm-factie-kaartlink magizoo-dier-naam"
                  onclick="window._openDetail('personages','${escArg(d.id)}')">${esc(d.naam)}</button>
                ${d.soort ? `<span class="magizoo-dier-soort">${esc(d.soort)}</span>` : ''}
                <span class="magizoo-dier-prijs">${esc(_bedragTekst(d.prijs) || 'gratis')}</span>
                <span class="magizoo-dier-stand">${
                  d.overleden ? `${icon('skull')} overleden`
                  : d.bij.length ? `${icon('heart')} bij ${d.bij.map(b => esc(b.alsNaam ? `${b.naam} (${b.alsNaam})` : b.naam)).join(', ')}`
                  : `${icon('paw-print')} vrij`}</span>
              </div>`).join('')}
          </div>`
          : `<p class="dm-hint">Nog geen dieren te adopteren. Zet op het kaartje van een dier <em>adopteerbaar</em> aan en geef hem een prijs; dan staat hij hier.</p>`)}`}

      ${_bewaarMerk('magizoo')}
    </div>`;
};

_bewaar.registreer('magizoo', {
  lees() {
    const config = window.app?.state?.meta?.magizoo || {};
    const kop = _dienstKopLees('magizoo');
    return {
      ...kop, naam: kop.naam || 'De Magizoöloog',
      prijs: _bedragLeesMunten('magizoo-prijs'), prijsVolledig: _bedragLeesMunten('magizoo-prijsvol'),
      cooldownMinuten: parseInt(document.getElementById('magizoo-cooldown')?.value) || 0,   // 5 = per lange rust, 0 = geen
      backdropId: _dienstBackdropUit('magizoo', config),
    };
  },
  async stuur(payload) { await api.saveMagizooConfig(payload); await _bewaarMeta('magizoo', 'magizoo'); },
});

// ── Madame Ursula — DM-instellingen ──

let _ursulaBackdropPending = null;
let _ursulaAktes = [];
let _ursulaActiveAkte = null;
let _ursulaSelectedAkte = null;

// De vijf zintuigen, met een icoon dat klopt. Er stond een bliksemschicht bij
// ruiken (`zap`), een muispijl bij voelen (`mouse-pointer-2`) en een
// laboratoriumkolf bij proeven — dat leest als een ander soort veld dan het is.
const URSULA_ZINTUIG_VELDEN = [
  { key: 'zien',    label: 'Zien',    icoon: 'eye' },
  { key: 'horen',   label: 'Horen',   icoon: 'bell-ring' },
  { key: 'ruiken',  label: 'Ruiken',  icoon: 'wind' },
  { key: 'proeven', label: 'Proeven', icoon: 'potion' },
  { key: 'voelen',  label: 'Voelen',  icoon: 'hand' },
];

async function _renderUrsulaSettings() {
  const el = _tabEl('ursula');
  if (!el) return;
  el.innerHTML = _dmLoading();

  const meta = window.app?.state?.meta || {};
  const config = meta.ursula || {};
  let personages = [], locaties = [];
  try { personages = await api.listEntities('personages'); } catch {}
  try { locaties  = await api.listEntities('locaties');  } catch {}
  const alle = [...personages, ...locaties];

  try { const r = await api.ursulaAktes(); _ursulaAktes = r.aktes || []; _ursulaActiveAkte = r.activeAkte || null; }
  catch { _ursulaAktes = []; _ursulaActiveAkte = null; }
  // Normaliseer: { num: null } betekent geen actieve akte
  if (_ursulaActiveAkte?.num == null) _ursulaActiveAkte = null;
  if ((!_ursulaSelectedAkte || !_ursulaAktes.some(a => a.key === _ursulaSelectedAkte)) && _ursulaAktes.length) {
    const next = _ursulaActiveAkte ? _ursulaAktes.find(a => a.num > (_ursulaActiveAkte.num ?? -1)) : null;
    _ursulaSelectedAkte = (next || _ursulaAktes[0]).key;
  }

  const prijs = config.prijs || { fl: 20 };
  const sel = _ursulaAktes.find(a => a.key === _ursulaSelectedAkte) || null;
  const v = sel?.voorspelling || {};
  const actiefLabel = _ursulaActiveAkte ? `Akte ${_ursulaActiveAkte.num} — ${esc(_ursulaActiveAkte.title || '')}` : 'geen';
  const doel = _ursulaActiveAkte ? _ursulaAktes.find(a => a.num > (_ursulaActiveAkte.num ?? -1)) : null;
  // Welke akte actief is en wat de spelers daardoor voorzien, stond hier als
  // regel uitleg. Dat is af te lezen aan de keuzelijst eronder (de actieve akte
  // staat er, en de volgende is de voorgeselecteerde). Wat blijft is de
  // waarschuwing dát er geen akte loopt — dan is deze dienst dicht en dat is
  // geen uitleg maar een stand van zaken.
  const actiefInfo = _ursulaActiveAkte ? '' :
    '<p class="dm-form-label" style="color:#c0392b;font-weight:600;margin:0 0 8px">' + icon('lock') + ' Geen actieve akte \u2014 ' + esc(config.naam || 'de waarzegger') + ' is nu niet beschikbaar voor spelers.</p>';

  el.innerHTML = `
    <div class="dm-feature-section">
      ${_dienstKopHtml({
        sleutel: 'ursula', config,
        personages, locaties,
        naamVoorbeeld: 'De waarzegger',
        groetVoorbeeld: 'Zij legt haar handen op de kristallen bol.',
      })}

      ${_bedragVeldHtml('ursula-prijs', prijs, { label: 'Prijs van een voorspelling' })}
      ${_bewaarMerk('ursula')}
    </div>

    <div class="dm-feature-section" style="margin-top:14px">
      <div class="dm-section-label">Voorspellingen per akte<span class="dm-sectie-hulp">${helpBtn('dm_waarzegger_akte')}</span></div>
      ${actiefInfo}

      ${_ursulaAktes.length === 0 ? '<p class="dm-form-label" style="opacity:.6">Nog geen aktes/hoofdstukken gedefinieerd.</p>' : `
      <div class="dm-form-row"><label class="dm-form-label">Akte</label>
        <select id="ursula-akte-select" class="dm-select" onchange="window._ursulaSelectAkte(this.value)">
          ${_ursulaAktes.map(a => `<option value="${esc(a.key)}" ${a.key === _ursulaSelectedAkte ? 'selected' : ''}>Akte ${a.num} — ${esc(a.title)}${a.voorspelling ? ' ✓' : ''}</option>`).join('')}
        </select></div>
      <!-- De iconen stonden mis: een bliksemschicht voor ruiken, een muispijl
           voor voelen, een laboratoriumkolf voor proeven. Nu een neus vol wind,
           een hand, een drank. En elk zintuig mag uit een **tafel** komen: dan
           ziet de ene ziener vuur en de andere een gezicht in het water. -->
      <!-- Eén tafel per zintuig was te fijn gesneden: een voorspelling is één
           beeld dat over vijf zintuigen verdeeld wordt, geen vijf losse potten
           om uit te trekken. Terug naar één tekstvak per zintuig — alleen de
           iconen kloppen nu wél. -->
      <div class="dm-form-row" style="flex-direction:column;gap:4px">
        ${URSULA_ZINTUIG_VELDEN.map(z => `
          <label class="dm-form-label" for="ursula-${z.key}">${icon(z.icoon)} ${esc(z.label)}</label>
          <textarea id="ursula-${z.key}" class="dm-input" rows="2" style="font-size:11px;resize:vertical">${esc(v[z.key] || '')}</textarea>`).join('')}
        <label class="dm-form-label" for="ursula-concreet">${icon('target')} Concrete kern (naam/locatie — onthuld bij een 6)</label>
        <textarea id="ursula-concreet" class="dm-input" rows="2" style="font-size:11px;resize:vertical">${esc(v.concreet || '')}</textarea>
      </div>
      <div class="dm-dienst-voet">
        <button class="dm-btn dm-btn-ghost" onclick="window._ursulaResetParty()" title="Wis de party-worp voor deze akte zodat opnieuw geworpen kan worden">${icon('refresh-cw')} Worp van de party wissen</button>
      </div>
      ${_bewaarMerk('voorspelling')}`}
    </div>`;
};

// Akte wisselen: alleen de voorspelling-tekstvelden verversen — géén volledige
// re-render (die zou de scroll resetten en niet-opgeslagen naam/prijs wissen).
window._ursulaSelectAkte = (key) => {
  _bewaar.nu('voorspelling');   // eerst wat er nog bij de vorige akte stond
  _ursulaSelectedAkte = key;
  const v = (_ursulaAktes.find(a => a.key === key) || {}).voorspelling || {};
  ['zien', 'horen', 'ruiken', 'proeven', 'voelen', 'concreet'].forEach(f => {
    const ta = document.getElementById('ursula-' + f);
    if (ta) ta.value = v[f] || '';
  });
  _bewaar.nul('voorspelling', document.querySelector('[data-bewaar="voorspelling"]'), true);
};

_bewaar.registreer('ursula', {
  lees() {
    const config = window.app?.state?.meta?.ursula || {};
    const kop = _dienstKopLees('ursula');
    return { ...kop, naam: kop.naam || 'De waarzegger', prijs: _bedragLeesMunten('ursula-prijs'), backdropId: _dienstBackdropUit('ursula', config) };
  },
  async stuur(payload) { await api.saveUrsulaConfig(payload); await _bewaarMeta('ursula', 'ursula'); },
});

_bewaar.registreer('voorspelling', {
  lees() {
    if (!_ursulaSelectedAkte) return null;
    const g = (id) => document.getElementById(id)?.value || '';
    const voorspelling = { concreet: g('ursula-concreet') };
    for (const z of URSULA_ZINTUIG_VELDEN) voorspelling[z.key] = g(`ursula-${z.key}`);
    return { akte: _ursulaSelectedAkte, voorspelling };
  },
  async stuur({ akte, voorspelling }) {
    await api.saveUrsulaVoorspelling(akte, voorspelling);
    const a = _ursulaAktes.find(x => x.key === akte);
    if (a) a.voorspelling = voorspelling;
    const opt = document.querySelector(`#ursula-akte-select option[value="${CSS.escape(akte)}"]`);
    if (opt && !opt.textContent.includes('✓')) opt.textContent += ' ✓';
  },
});

window._ursulaResetParty = async () => {
  if (!confirm('De party-voorspelling voor deze akte wissen zodat de groep opnieuw kan werpen?')) return;
  try { await api.ursulaReset(_ursulaSelectedAkte || undefined); }
  catch (err) { alert('Reset mislukt: ' + err.message); }
};



// ── De Tempel — DM-instellingen ──

let _tempelGodenDraft = [];
let _tempelLocaties = [];
let _tempelAlle = [];
let _tempelGodKaartjes = [];
let _tempelBackdropPending = null;
let _tempelEntityPortretOpties = [];
let _tempelBackdropOpties = [];

async function _renderTempelSettings() {
  const el = _tabEl('tempel');
  if (!el) return;
  el.innerHTML = _dmLoading();

  let data;
  try { data = await api.getTempel(); }
  catch (e) { el.innerHTML = `<div class="dm-feature-section"><div class="dm-section-label">Fout: ${esc(String(e?.message || e))}</div></div>`; return; }
  const config = data.config || {};
  _tempelGodenDraft = (config.goden || []).map((g, i) => ({ ...g, id: g.id || `god_oud_${i}` }));

  let personages = [], locaties = [];
  try { personages = await api.listEntities('personages'); } catch {}
  try { locaties  = await api.listEntities('locaties');  } catch {}
  const alle = [...personages, ...locaties];

  // Build entity option lists for per-god image pickers
  _tempelEntityPortretOpties = [{ value: '', label: '— geen —' }, ...[...personages, ...locaties]
    .map(e => ({ value: e.id, label: e.name || e.id }))];
  _tempelBackdropOpties = [{ value: '', label: '— geen —' }, ...locaties
    .map(e => ({ value: e.id, label: e.name || e.id }))];
  _tempelLocaties = locaties;
  _tempelAlle = [...personages, ...locaties];
  // De zegeningen, vloeken en eden van elke god staan als voorwerpkaartje in
  // het archief (`data.godNaam`). Ze waren hier niet te zien, terwijl ze de
  // inhoud van een altaar zíjn — dus stond er "beheer die in het archief"
  // zonder dat je kon zien wát daar stond.
  try { _tempelGodKaartjes = await api.listEntities('voorwerpen'); } catch { _tempelGodKaartjes = []; }

  el.innerHTML = `
    <div class="dm-feature-section">
      <!-- Dit tabblad is een **overzicht**, net als de Markt: er vallen
           meerdere tempels onder. Een opperpriester, een locatiekaartje, een
           achtergrond of een begroeting horen dus niet hier maar bij de god
           waar ze bij horen — daar staan ze ook al, per god, verderop.
           Wat hier wél thuishoort is wat voor álle altaren geldt: hoe het
           onderdeel heet en wat de standaardprijzen zijn. -->
      <div class="dm-subgroep-label dm-dienst-kop">Algemeen</div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="tempel-naam">Naam</label>
        <input id="tempel-naam" class="dm-input" value="${esc(config.naam || '')}" placeholder="Tempels">
      </div>

      <input id="tempel-voorwerp" type="hidden" value="${esc(config.voorwerpNaam || 'Votiefmunt van {god}')}">

      ${_dienstSectieKop('coins', 'Standaardprijzen', 'dm_tempel_prijzen')}
      ${_bedragVeldHtml('tempel-prijs', config.prijs || { fl: 25 }, { label: 'Eenmalige zegen' })}
      <!-- Een eedprijs en een boete zijn zinloos in een tempel zonder eden. -->
      ${window._deelAan?.('tempel-eden') === false ? '' : `
        ${_bedragVeldHtml('tempel-eedprijs', config.eedPrijs || { fl: 50 }, { label: 'Eed' })}
        ${_bedragVeldHtml('tempel-boeteprijs', config.boetePrijs || { fl: 100 }, { label: 'Boete na een vloek' })}`}

      ${window._deelAan?.('tempel-eden') === false ? _deelUitHtml('Eden en vloeken') : `
        ${_dienstSectieKop('scroll-text', 'Actieve eden en vloeken', 'dm_tempel_eden')}
        <div id="tempel-eden"></div>`}

      ${_dienstSectieKop('church', 'Goden', 'dm_tempel_goden')}
      <div id="tempel-goden"></div>
      <div class="dm-form-row">
        <button class="dm-btn dm-btn-ghost" onclick="window._tempelGodToevoegen()" title="God toevoegen">${icon('plus')} God</button>
      </div>

      ${_bewaarMerk('tempel')}
    </div>
  `;
  _renderTempelGodenRows();
  _renderTempelEden();
};

async function _renderTempelEden() {
  const wrap = document.getElementById('tempel-eden');
  if (!wrap) return;
  let eden = [];
  try { eden = await api.tempelEden(); } catch {}
  if (!eden.length) {
    wrap.innerHTML = '<p class="dm-form-label" style="opacity:.6">Geen actieve eden of vloeken.</p>';
    return;
  }
  wrap.innerHTML = eden.map(e => `
    <div class="dm-form-row" style="gap:6px;align-items:center;border:1px solid rgba(196,168,122,0.2);border-radius:6px;padding:6px;margin-bottom:6px">
      <span style="flex:1">
        ${e.status === 'vloek' ? icon('skull') : icon('scroll-text')} <strong>${esc(e.characterName)}</strong> — ${esc(e.godNaam)}
        <span style="display:block;opacity:.7;font-size:11px">${esc(e.effect || '')}</span>
      </span>
      ${e.status === 'vloek'
        ? `<button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._tempelEedHef('${escArg(e.characterId)}')" title="Hef de vloek op">Hef op</button>`
        : `<button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._tempelEedVerbreek('${escArg(e.characterId)}')" title="Verbreek de eed → vloek">Verbreek</button>
           <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._tempelEedHef('${escArg(e.characterId)}')" title="Eed opheffen (correctie)">✕</button>`}
    </div>`).join('');
};

window._tempelEedVerbreek = async (characterId) => {
  if (!confirm('Deze eed verbreken? De speler wordt vervloekt tot er boete is gedaan.')) return;
  try { await api.tempelEedVerbreek(characterId); await _renderTempelEden(); }
  catch (err) { alert(err.message || 'Mislukt'); }
};

window._tempelEedHef = async (characterId) => {
  if (!confirm('Deze eed of vloek opheffen?')) return;
  try { await api.tempelEedHef(characterId); await _renderTempelEden(); }
  catch (err) { alert(err.message || 'Mislukt'); }
};

function _renderTempelGodenRows() {
  const wrap = document.getElementById('tempel-goden');
  if (!wrap) return;
  // Een god werkt nu als een dienst: je koppelt kaartjes in plaats van velden
  // over te tikken. Drie keuzelijsten met honderden namen zijn drie zoekvelden
  // geworden, en de achtergrond komt — net als bij de herberg — van het
  // locatiekaartje. Wat op een kaartje staat hoeft hier niet nog eens.
  const zoekveld = (i, veld, label, lijst, waarde, plaats) => `
    <div class="dm-form-row">
      <label class="dm-form-label" for="god-${i}-${veld}">${esc(label)}</label>
      <input id="god-${i}-${veld}" class="dm-input dm-input-sm" list="tempel-${veld}-dl" autocomplete="off"
        placeholder="${esc(plaats)}" value="${esc(waarde)}"
        onchange="window._tempelGodKaartje(${i},'${veld}',this.value)">
    </div>`;

  const naamVan = (id, lijst) => (lijst.find(e => e.value === id)?.label) || '';

  wrap.innerHTML = `
    <datalist id="tempel-imageId-dl">${_tempelEntityPortretOpties.filter(e => e.value).map(e => `<option value="${esc(e.label)}"></option>`).join('')}</datalist>
    <datalist id="tempel-priestImageId-dl">${_tempelEntityPortretOpties.filter(e => e.value).map(e => `<option value="${esc(e.label)}"></option>`).join('')}</datalist>
    <datalist id="tempel-backdropId-dl">${_tempelBackdropOpties.filter(e => e.value).map(e => `<option value="${esc(e.label)}"></option>`).join('')}</datalist>
    ` + (_tempelGodenDraft.map((g, i) => `
    <details class="dm-tempel-god"${g.naam ? '' : ' open'}>
      <summary class="dm-tempel-god-kop">
        <span class="dm-tempel-god-naam">${esc(g.naam || 'Nieuwe god')}</span>
        ${g.domein ? `<span class="dm-tempel-god-domein">${esc(g.domein)}</span>` : ''}
      </summary>
      <div class="dm-tempel-god-body">
        <div class="dm-form-row">
          <label class="dm-form-label" for="god-${i}-naam">Naam</label>
          <input id="god-${i}-naam" class="dm-input dm-input-sm" placeholder="Naam van de god"
            value="${esc(g.naam || '')}" oninput="window._tempelGodEdit(${i},'naam',this.value)"
            onchange="window._tempelGodNaamKoppel(${i})">
        </div>
        <div class="dm-feature-row" style="gap:8px">
          <div style="flex:1"><div class="dm-form-row">
            <label class="dm-form-label" for="god-${i}-domein">Domein</label>
            <input id="god-${i}-domein" class="dm-input dm-input-sm" placeholder="Waar hij over gaat"
              value="${esc(g.domein || '')}" oninput="window._tempelGodEdit(${i},'domein',this.value)">
          </div></div>
          <div style="flex:1"><div class="dm-form-row">
            <label class="dm-form-label" for="god-${i}-symbool">Symbool</label>
            <input id="god-${i}-symbool" class="dm-input dm-input-sm" placeholder="Waaraan je hem herkent"
              value="${esc(g.symbool || '')}" oninput="window._tempelGodEdit(${i},'symbool',this.value)">
          </div></div>
        </div>

        <!-- Zelfde volgorde als bij een dienst: eerst waar het is. Aan een
             locatiekaartje hangt vaak al een priester, en de god heet meestal
             zoals zijn kaartje — allebei worden ze daarom aangeboden zodra je
             de locatie kiest. -->
        ${zoekveld(i, 'backdropId', 'Locatie', _tempelBackdropOpties,
                   naamVan(g.backdropId, _tempelBackdropOpties), 'Zoek het altaar of de tempel…')}
        ${zoekveld(i, 'priestImageId', 'Priester', _tempelEntityPortretOpties,
                   naamVan(g.priestImageId, _tempelEntityPortretOpties), 'Volgt uit de locatie, of kies zelf…')}
        ${zoekveld(i, 'imageId', 'God', _tempelEntityPortretOpties,
                   naamVan(g.imageId, _tempelEntityPortretOpties), 'Volgt uit de naam, of kies zelf…')}

        <!-- Zelfde logica als bij een dienst: een tafel met begroetingen, en
             er wordt er bij elk bezoek één gekozen. -->
        <div class="dm-form-row">
          <label class="dm-form-label" for="god-${i}-groettafel">Begroeting (tafel)</label>
          <div class="dm-feature-row" style="gap:6px;flex:1;min-width:0">
            <select id="god-${i}-groettafel" class="dm-select dm-input-sm" style="flex:1;min-width:0"
              onchange="window._tempelGodEdit(${i},'groetTafelId',this.value)">
              <option value="">— Geen begroeting —</option>
              ${(_tables || []).map(t => `<option value="${esc(t.id)}"${g.groetTafelId === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
            </select>
            <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
              onclick="window._tempelGodTafelNieuw(${i})" title="Maak een tafel voor deze priester">${icon('plus')} Nieuw</button>
            <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
              onclick="window._tempelGodTafelBewerk(${i})" title="Deze tafel openen in het Tafels-tabblad">${icon('pencil')} Bewerken</button>
          </div>
        </div>

        <!-- Alle drie de prijzen kunnen per god afwijken; er was er maar één.
             Leeg betekent: de standaardprijs bovenaan. -->
        <div class="dm-form-row"><label class="dm-form-label">Eigen prijzen</label></div>
        <div class="dm-feature-row" style="gap:8px;flex-wrap:wrap">
          <div style="flex:1;min-width:110px">${_bedragVeldHtml(`god-${i}-prijs`, g.prijs, { label: 'Zegen', klasse: 'dm-input dm-input-sm' })}</div>
          <div style="flex:1;min-width:110px">${_bedragVeldHtml(`god-${i}-eedprijs`, g.eedPrijs, { label: 'Eed', klasse: 'dm-input dm-input-sm' })}</div>
          <div style="flex:1;min-width:110px">${_bedragVeldHtml(`god-${i}-boeteprijs`, g.boetePrijs, { label: 'Boete', klasse: 'dm-input dm-input-sm' })}</div>
        </div>

        ${_godKaartjesHtml(g)}

        <div class="dm-form-row">
          <button class="dm-btn dm-btn-ghost dm-btn-sm dm-btn-danger" onclick="window._tempelGodVerwijderen(${i})"
            title="Deze god weghalen">${icon('trash')} Verwijderen</button>
        </div>
      </div>
    </details>
  `).join('') || '<p class="dm-hint">Nog geen goden toegevoegd.</p>');
};

// De zegeningen, vloeken en eden van een god: voorwerpkaartjes met
// `data.godNaam`. Ze stonden hier niet, terwijl ze de inhoud van het altaar
// zijn — er stond alleen "beheer die in het archief", zonder te laten zien wát
// daar stond. Read-only: het kaartje is en blijft de bron.
const _GOD_KAART_SOORT = {
  zegen: { label: 'Zegeningen', ic: 'sparkles' },
  eed:   { label: 'Eden',       ic: 'scroll-text' },
  vloek: { label: 'Vloeken',    ic: 'skull' },
};

function _godKaartjesHtml(g) {
  const naam = (g?.naam || '').trim().toLowerCase();
  if (!naam) return '';
  const mijn = (_tempelGodKaartjes || []).filter(v => (v.data?.godNaam || '').trim().toLowerCase() === naam);
  if (!mijn.length) {
    return `<p class="dm-hint" style="font-size:11px">Nog geen zegeningen, eden of vloeken. Maak ze als voorwerpkaartje in het archief en vul daar <em>${esc(g.naam)}</em> in als god.</p>`;
  }
  let html = '';
  for (const [soort, meta] of Object.entries(_GOD_KAART_SOORT)) {
    const rij = mijn.filter(v => (v.data?.goddelijkType || '') === soort);
    if (!rij.length) continue;
    html += `<div class="dm-god-kaartrij">
      <span class="dm-god-kaartlbl">${icon(meta.ic)} ${meta.label}</span>
      <div class="dm-god-kaartchips">
        ${rij.map(v => `<button type="button" class="dm-god-kaart"
          onclick="window._openDetail('voorwerpen','${escArg(v.id)}')"
          title="Open ${esc(v.name || '')}">${esc(v.name || '')}</button>`).join('')}
      </div>
    </div>`;
  }
  const rest = mijn.filter(v => !_GOD_KAART_SOORT[v.data?.goddelijkType || '']);
  if (rest.length) {
    html += `<div class="dm-god-kaartrij">
      <span class="dm-god-kaartlbl">${icon('package')} Overig</span>
      <div class="dm-god-kaartchips">${rest.map(v => `<button type="button" class="dm-god-kaart"
        onclick="window._openDetail('voorwerpen','${escArg(v.id)}')">${esc(v.name || '')}</button>`).join('')}</div>
    </div>`;
  }
  return `<div class="dm-god-kaarten">
    <div class="dm-form-row"><label class="dm-form-label">Van deze god (in het archief)</label></div>
    ${html}
  </div>`;
}

// Een getypte naam terug naar het id van het kaartje. Leeg = geen koppeling;
// een naam die niet bestaat laat het veld staan maar koppelt niets — zoals
// overal in de app.
window._tempelGodKaartje = (i, veld, waarde) => {
  const g = _tempelGodenDraft[i];
  if (!g) return;
  const lijst = veld === 'backdropId' ? _tempelBackdropOpties : _tempelEntityPortretOpties;
  const n = (waarde || '').trim().toLowerCase();
  const raak = n ? lijst.find(e => (e.label || '').toLowerCase() === n && e.value) : null;
  if (raak) g[veld] = raak.value; else delete g[veld];

  // Heeft de god nog geen naam maar wel een kaartje, dan is dat zijn naam.
  if (veld === 'imageId' && raak && !(g.naam || '').trim()) {
    g.naam = raak.label;
    const veldEl = document.getElementById(`god-${i}-naam`);
    if (veldEl) veldEl.value = raak.label;
    const kop = document.querySelectorAll('#tempel-goden .dm-tempel-god-naam')[i];
    if (kop) kop.textContent = raak.label;
  }

  // Domein en heilig symbool staan al op dat kaartje (een personage met
  // `subtype: 'god'` heeft die twee velden). Ze hier nog eens intikken is
  // dubbelop; we vullen ze aan zolang ze leeg zijn.
  if (veld === 'imageId' && raak) _tempelGodVeldenUitKaart(i, raak.value);

  // Kies je de locatie, dan bieden we aan wie daar staat.
  if (veld === 'backdropId' && raak) _tempelGodUitLocatie(i, raak.value);
};

// Domein en symbool overnemen van het godkaartje — alleen als ze hier nog leeg
// zijn, zodat een eigen invulling blijft staan.
function _tempelGodVeldenUitKaart(i, kaartId) {
  const g = _tempelGodenDraft[i];
  const kaart = (_tempelAlle || []).find(e => e.id === kaartId);
  if (!g || !kaart) return;
  for (const veld of ['domein', 'symbool']) {
    const el = document.getElementById(`god-${i}-${veld}`);
    const uitKaart = (kaart.data?.[veld] || '').trim();
    if (!el || el.value.trim() || !uitKaart) continue;
    el.value = uitKaart;
    el.classList.add('is-afgeleid');
    el.title = `Overgenomen van het kaartje van ${kaart.name}. Typ er iets anders overheen om af te wijken.`;
    g[veld] = uitKaart;
  }
}

// De priester van een altaar staat meestal al op het locatiekaartje, in de
// betrokkenenlijst. Vullen we hem daaruit aan — alleen als het veld nog leeg
// is, zodat een eigen keuze altijd wint.
function _tempelGodUitLocatie(i, locId) {
  const g = _tempelGodenDraft[i];
  const el = document.getElementById(`god-${i}-priestImageId`);
  if (!g || !el || el.value.trim()) return;
  const loc = (_tempelLocaties || []).find(l => l.id === locId);
  const baas = loc && _eigenaarVanLocatie(loc);
  if (!baas) return;
  const kaart = (_tempelAlle || []).find(e =>
    e.id === baas.id || (e.name || '').toLowerCase() === (baas.naam || '').toLowerCase());
  if (!kaart) return;
  el.value = kaart.name;
  el.classList.add('is-afgeleid');
  el.title = `Overgenomen van ${loc.name}. Typ een andere naam om het te overschrijven.`;
  g.priestImageId = kaart.id;
}

// En de god zelf: heet hij zoals een bestaand kaartje, dan is dat hem. Dat
// scheelt dertien keer hetzelfde opzoeken.
window._tempelGodNaamKoppel = (i) => {
  const g = _tempelGodenDraft[i];
  const el = document.getElementById(`god-${i}-imageId`);
  if (!g || !el || el.value.trim() || !(g.naam || '').trim()) return;
  const n = g.naam.trim().toLowerCase();
  const kaart = (_tempelAlle || []).find(e => (e.name || '').toLowerCase() === n);
  if (!kaart) return;
  el.value = kaart.name;
  el.classList.add('is-afgeleid');
  el.title = 'Gevonden op naam. Typ een andere naam om het te overschrijven.';
  g.imageId = kaart.id;
};

window._tempelGodTafelNieuw = async (i) => {
  const g = _tempelGodenDraft[i];
  try {
    const tafel = await api.post('/tables', {
      name: `Begroeting — ${(g?.naam || 'priester').trim()}`, type: 'simple',
      entries: ['Welkom, pelgrim. Waarvoor bent u hier?'],
    });
    _tables = await api.listTables().catch(() => _tables);
    if (g) g.groetTafelId = tafel.id;
    _renderTempelGodenRows();
    window._tempelGodTafelBewerk(i);
  } catch (e) { alert('Tafel maken mislukt: ' + e.message); }
};

window._tempelGodTafelBewerk = (i) => {
  const id = _tempelGodenDraft[i]?.groetTafelId;
  if (!id) { alert('Kies eerst een tafel, of maak er een.'); return; }
  _tafelTerugNaar = 'tempel';
  window.dmPanel.switchTab('tafels');
  setTimeout(() => { try { window.dmPanel.tabelEdit(id); } catch {} }, 160);
};

window._tempelGodEdit = (i, field, value) => {
  const g = _tempelGodenDraft[i];
  if (!g) return;
  if (value === '' || value == null) delete g[field]; else g[field] = value;
  // De naam in de kop meelaten lopen terwijl je hem tikt.
  if (field === 'naam') {
    const kop = document.querySelectorAll('#tempel-goden .dm-tempel-god-naam')[i];
    if (kop) kop.textContent = value || 'Nieuwe god';
  }
};

window._tempelGodEditLines = (i, value) => {
  const g = _tempelGodenDraft[i];
  if (!g) return;
  g.eenmaligeZegens = value.split('\n').map(l => l.trim()).filter(Boolean);
};

window._tempelGodToevoegen = () => {
  _tempelGodenDraft.push({ id: 'god_' + Date.now(), naam: '', domein: '', symbool: '', zegen: '', vloek: '', eenmaligeZegens: [] });
  _renderTempelGodenRows();
};

window._tempelGodVerwijderen = (i) => {
  const naam = _tempelGodenDraft[i]?.naam;
  if (naam && !confirm(`Het altaar van "${naam}" weghalen? De kaartjes van zijn zegens en eden blijven bestaan.`)) return;
  _tempelGodenDraft.splice(i, 1);
  _renderTempelGodenRows();
  _bewaarRaak('tempel');
};

_bewaar.registreer('tempel', {
  lees() {
  const config = window.app?.state?.meta?.tempel || {};
  const naam = document.getElementById('tempel-naam')?.value.trim() || '';
  const voorwerpNaam = document.getElementById('tempel-voorwerp')?.value.trim() || 'Votiefmunt van {god}';
  const goden = _tempelGodenDraft
    .map(g => ({ ...g, naam: naamOfOud(g.naam, g.id, config.goden), _i: _tempelGodenDraft.indexOf(g) }))
    .filter(g => g.naam)
    .map(g => ({
      id: g.id,
      naam: g.naam,
      domein: (g.domein || '').trim(),
      symbool: (g.symbool || '').trim(),
      zegen: (g.zegen || '').trim(),
      vloek: (g.vloek || '').trim(),
      eenmaligeZegens: (g.eenmaligeZegens || []).filter(Boolean),
      ...(() => {
        const i = g._i;
        const uit = {};
        for (const [veld, id] of [['prijs', 'prijs'], ['eedPrijs', 'eedprijs'], ['boetePrijs', 'boeteprijs']]) {
          const p = _bedragLeesMunten(`god-${i}-${id}`);
          if (p.fl || p.kn || p.cl) uit[veld] = p;
        }
        return uit;
      })(),
      ...(g.imageId      ? { imageId:      g.imageId }      : {}),
      ...(g.priestImageId? { priestImageId:g.priestImageId } : {}),
      ...(g.backdropId   ? { backdropId:   g.backdropId }   : {}),
      ...(g.priesterGreet? { priesterGreet:g.priesterGreet } : {}),
      ...(g.groetTafelId ? { groetTafelId: g.groetTafelId } : {}),
    }));
    // Staan de eden uit, dan zijn die velden er niet; dan laten we hun
    // opgeslagen waarde met rust in plaats van hem op nul te zetten.
    const _eden = window._deelAan?.('tempel-eden') !== false;
    return {
      naam: naam || 'Tempels',
      prijs: _bedragLeesMunten('tempel-prijs'),
      ...(_eden ? {
        eedPrijs:   _bedragLeesMunten('tempel-eedprijs'),
        boetePrijs: _bedragLeesMunten('tempel-boeteprijs'),
      } : {}),
      voorwerpNaam, goden,
    };
  },
  async stuur(payload) { await api.saveTempelConfig(payload); await _bewaarMeta(); },
});


// Hoe deze campagne haar facties noemt. Eén veld, één plek: de zijbalk, de
// sectiekop, de DM-tab en de hulptekst lezen allemaal window._factiesLabel().
async function _factiesLabelSave(waarde) {
  const label = String(waarde || '').trim().slice(0, 40);
  try {
    await api.saveAppMeta({ factiesLabel: label });
    // De client houdt meta zelf bij; zonder deze regel blijft het scherm de
    // oude naam tonen tot je herlaadt.
    if (window.app?.state?.meta) {
      if (label) window.app.state.meta.factiesLabel = label;
      else delete window.app.state.meta.factiesLabel;
    }
    window._zetDienstLabels?.();
    // Alleen hertekenen als de tab ook echt openstaat; _renderFactiesDM stapt
    // zelf uit als het element er niet is.
    _renderFactiesDM();
    window._showToast?.(`Heet nu "${window._factiesLabel()}"`);
    // Bewust een toast en geen alert(): een modale dialoog blokkeert alles wat
    // erna komt, en dit is een naamveld — geen reden om het scherm stil te
    // zetten.
  } catch (e) { window._showToast?.('Opslaan mislukt: ' + e.message); }
}

// ── Facties & Aanzien ──

// De vier tabjes van een factiekaart. Zelfde indeling als een dienst: eerst wie
// ze zijn, dan wie erbij horen, dan wat je ze stuurt, dan hoe ver ze je laten
// klimmen.
const _FACTIE_SUBTABS = [
  { id: 'algemeen', label: 'Algemeen', icoon: 'landmark' },
  { id: 'leden',    label: 'Leden',    icoon: 'users'    },
  { id: 'brief',    label: 'Brief',    icoon: 'mail'     },
  { id: 'rangen',   label: 'Rangen',   icoon: 'star'     },
];
const _FACTIE_SUBTAB_HULP = { leden: 'dm_facties_leden', rangen: 'dm_facties_rangen' };

// Per factie onthouden welk tabje openstond en of de kaart uitgeklapt was.
// Zonder dat springt elke rangwijziging je terug naar Algemeen en klapt de
// kaart dicht — _renderFactiesDM tekent de hele lijst opnieuw.
const _factieSubtabs = new Map();
function _factieSubtab(id) { return _factieSubtabs.get(id) || 'algemeen'; }


window._factieSubtabKies = (id, sub) => {
  _factieSubtabs.set(id, sub);
  document.querySelectorAll(`.factie-dm-paneel[data-factie="${id}"]`).forEach(p => {
    p.hidden = p.dataset.sub !== sub;
  });
  // Zoek de balk op vanuit een paneel dat we net omgezet hebben. Eerst kijken of
  // er een `factie-dm-kaart-<id>` bestaat ging mis zodra het venster openstond:
  // dat kaartje staat nog ín de lijst erachter, heeft daar geen tabbalk meer, en
  // dus verschoof de streep niet mee terwijl de panelen wél wisselden.
  const paneel = document.querySelector(`.factie-dm-paneel[data-factie="${id}"]`);
  const bak = paneel?.closest('.factie-venster') || paneel?.parentElement
    || document.getElementById('m-body');
  bak?.querySelectorAll('.dm-subtab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.subtab === sub);
  });
  // Het boekje in de balk hoort bij het tabje, niet bij de kaart.
  const slot = bak?.querySelector('.dm-subtab-hulp');
  if (slot) {
    const sleutel = _FACTIE_SUBTAB_HULP[sub];
    slot.innerHTML = sleutel && window._heeftHelp?.(sleutel) ? (window._helpBtn?.(sleutel) ?? '') : '';
  }
};

// Vier zegels in plaats van een keuzelijst met de woorden "hout, metaal, staal".
// Wat die woorden betékenen is een kleur — van de lak op de brief en van het
// briefhoofd — dus laat je die zien, met het embleem van de factie erin. Zo kies
// je waar je naar kijkt in plaats van te raden wat een woord oplevert.
const _FACTIE_STIJLEN = [
  { id: '',        label: 'Goud',   hex: '#b8860b' },
  { id: 'hout',    label: 'Hout',   hex: '#8a5a2a' },
  { id: 'metaal',  label: 'Metaal', hex: '#9a9aa8' },
  { id: 'staal',   label: 'Staal',  hex: '#5b7a9a' },
];

// Zelfde afleiding als `_factieEmbleem` op de server; hier alleen om het in de
// editor te kunnen tonen zonder een ronde langs de server.
const _ORG_ICOON_LOKAAL = {
  Politiek: 'landmark', Adelhuis: 'castle', Militair: 'shield', Wacht: 'shield-half',
  Orde: 'star', Gilde: 'package', Handelshuis: 'coins', Compagnie: 'building',
  Religieus: 'church', Klooster: 'church', Cultus: 'sparkles', Genootschap: 'book-open',
  School: 'book-open', Crimineel: 'stiletto', Bende: 'skull', Huurlingen: 'swords',
  Factie: 'swords', Volk: 'users', Familie: 'house', Overig: 'landmark',
};
function _factieEmbleemLokaal(f, org) {
  const eigen = String(org?.data?.icoon || '').trim();
  if (eigen) return eigen;
  const type = String(org?.data?.orgType || '').trim();
  return _ORG_ICOON_LOKAAL[type] || f?.embleem || 'landmark';
}


let _factiesDraft = [];
let _factiesLiveData = [];
let _factiesVoorwerpen   = [];
let _factiesOrganisaties = [];
let _factiesLocaties     = [];
let _factiesPersonages   = [];

async function _renderFactiesSettings() {
  const el = _tabEl('facties');
  if (!el) return;
  el.innerHTML = _dmLoading();
  let data = null;
  try { data = await api.getFacties(); } catch {}
  try {
    const [vd, od, ld, pd] = await Promise.all([
      api.listEntities('voorwerpen').catch(() => []),
      api.listEntities('organisaties').catch(() => []),
      api.listEntities('locaties').catch(() => []),
      api.listEntities('personages').catch(() => []),
    ]);
    _factiesVoorwerpen   = vd || [];
    _factiesOrganisaties = od || [];
    _factiesLocaties     = ld || [];
    _factiesPersonages   = pd || [];
  } catch { _factiesVoorwerpen = []; _factiesOrganisaties = []; _factiesLocaties = []; _factiesPersonages = []; }
  _factiesLiveData = data?.facties || [];
  _factiesDraft = _factiesLiveData.map(f => ({
    id: f.id, naam: f.naam, embleem: f.embleem || 'landmark', stijl: f.stijl || '',
    beschrijving: f.beschrijving, entityId: f.entityId || '',
    locatieEntityId: f.locatieEntityId || '',
    npcEntityId:     f.npcEntityId     || '',
    npcGreet:        f.npcGreet        || '',
    groetTafelId:    f.groetTafelId    || '',
    briefstijl:      f.briefstijl      || '',
    ledenRang:       { ...(f.ledenRang || {}) },
    leden: (f.leden || []).map(l => ({ entityId: l.entityId, rang: l.rang || '' })),
    uitnodiging:      f.uitnodiging      || '',
    uitnodigingTitel: f.uitnodigingTitel || '',
    briefAfzender:    f.briefAfzender    || '',
    briefDatum:       f.briefDatum       || '',
    briefthema:       f.briefthema       || '',
    rangen: (f.rangen || []).map(r => ({
      naam: r.naam, renown: r.renown, voordelen: r.voordelen || '',
      // `vereist` stond niet in dit model en werd ook niet meegestuurd bij het
      // opslaan: één klik op Opslaan wiste dus elke level- of missie-eis die er
      // stond. De server kende het veld al en spelers zagen het ook.
      vereist: { level: r.vereist?.level || '', missies: r.vereist?.missies || '' },
      // Eén lijst met een type erop. Een factie uit de oude vorm heeft `boons`
      // (altijd een voorwerp) en soms een los `titel`-veld; die lezen we hier om
      // zodat de editor nooit twee soorten tegelijk hoeft te tonen.
      unlocks: Array.isArray(r.unlocks) && r.unlocks.length
        ? r.unlocks.map(u => ({ ...u }))
        : [
            ...(r.boons || []).map(b => b.entityId
              ? { type: 'voorwerp', entityId: b.entityId, naam: b.naam || '' }
              : { type: 'tekst', naam: b.naam || '', tekst: b.tekst || '' }),
            ...(r.titel ? [{ type: 'titel', titel: r.titel }] : []),
          ],
    })),
  }));
  _renderFactiesDM();
};

// Een koppelveld bij een factie: typen en kiezen, zoals overal. De drie
// keuzelijsten hier hadden honderden namen; met zeven facties is dat zeven keer
// scrollen naar dezelfde organisatie.
function _factieKaartVeld(fi, veld, label, lijst, waarde, plaats) {
  const dl = `factie-${veld}-dl`;
  const naam = (lijst.find(e => e.id === waarde)?.name) || '';
  return `
    <div class="dm-form-row" style="margin-top:4px">
      <label class="dm-form-label" for="factie-${fi}-${veld}">${esc(label)}</label>
      <input id="factie-${fi}-${veld}" class="dm-input dm-input-sm" list="${dl}" autocomplete="off"
        placeholder="${esc(plaats)}" value="${esc(naam)}"
        onchange="window._factieKaartje(${fi},'${veld}',this.value)">
      <datalist id="${dl}">${[...lijst].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'))
        .map(e => `<option value="${esc(e.name || '')}"></option>`).join('')}</datalist>
    </div>`;
}

const _FACTIE_LIJST = {
  entityId:        () => _factiesOrganisaties,
  locatieEntityId: () => _factiesLocaties,
  npcEntityId:     () => _factiesPersonages,
};

window._factieKaartje = (fi, veld, waarde) => {
  const f = _factiesDraft[fi];
  if (!f) return;
  const lijst = (_FACTIE_LIJST[veld] || (() => []))();
  const n = (waarde || '').trim().toLowerCase();
  const raak = n ? lijst.find(e => (e.name || '').toLowerCase() === n) : null;
  f[veld] = raak ? raak.id : '';

  // Nog geen naam? Dan is de organisatie de naam.
  if (veld === 'entityId' && raak && !(f.naam || '').trim()) {
    f.naam = raak.name;
    const kop = document.querySelector(`#factie-dm-kaart-${f.id} .factie-dm-naam`);
    if (kop) kop.textContent = raak.name;
  }
  // Het hoofd staat meestal al op het organisatiekaartje (de betrokkenenlijst
  // die ook het organogram tekent). Aanvullen zolang het veld leeg is.
  if ((veld === 'entityId' || veld === 'locatieEntityId') && raak) _factieHoofdUitKaart(fi, raak);
};

function _factieHoofdUitKaart(fi, kaart) {
  const el = document.getElementById(`factie-${fi}-npcEntityId`);
  if (!el || el.value.trim()) return;
  const baas = _eigenaarVanLocatie(kaart);
  if (!baas) return;
  const p = _factiesPersonages.find(e =>
    e.id === baas.id || (e.name || '').toLowerCase() === (baas.naam || '').toLowerCase());
  if (!p) return;
  el.value = p.name;
  el.classList.add('is-afgeleid');
  el.title = `Overgenomen van ${kaart.name}. Typ een andere naam om het te overschrijven.`;
  const f = _factiesDraft[fi];
  if (f) f.npcEntityId = p.id;
}

window._factieTafelNieuw = async (fi) => {
  const f = _factiesDraft[fi];
  try {
    const tafel = await api.post('/tables', {
      name: `Begroeting — ${(f?.naam || 'factie').trim()}`, type: 'simple',
      entries: [`Welkom bij ${(f?.naam || 'ons').trim()}.`],
    });
    _tables = await api.listTables().catch(() => _tables);
    if (f) f.groetTafelId = tafel.id;
    _renderFactiesDM();
    window._factieTafelBewerk(fi);
  } catch (e) { alert('Tafel maken mislukt: ' + e.message); }
};

window._factieTafelBewerk = (fi) => {
  const id = _factiesDraft[fi]?.groetTafelId;
  if (!id) { alert('Kies eerst een tafel, of maak er een.'); return; }
  _tafelTerugNaar = 'facties';
  window.dmPanel.switchTab('tafels');
  setTimeout(() => { try { window.dmPanel.tabelEdit(id); } catch {} }, 160);
};

// Het embleem stond hier als eigen keuzerij, terwijl het organisatiekaartje
// al een teken heeft. Twee pickers voor één symbool; nu volgt de factie het
// kaartje en zet je het teken dáár — waar het ook de kaartenlijst, wikilinks
// en het organogram bedient.
// ── Een factie bewerken: eigen venster ───────────────────────────────────────
// In de lijst staat de stand — wie het kent, hoeveel aanzien, welke rang. Alles
// wat je instelt zit hier, in dezelfde vier tabjes, maar met de ruimte van een
// kaartje in plaats van een uitklap onder een regel.
window._factieBewerk = (fi) => {
  const f = _factiesDraft[fi];
  if (!f) return;
  _factieVensterIdx = fi;
  window.app.openModal(
    `${icon('pencil')} ${esc(f.naam || 'Factie')}`,
    'Kaartjes, leden, brief en rangen',
    _factieVensterHtml(fi),
    'dm_facties',
  );
  _renderFactieRangen(fi);
};

let _factieVensterIdx = null;

function _factieVensterHtml(fi) {
  const f = _factiesDraft[fi];
  const org = f.entityId ? _factiesOrganisaties.find(o => o.id === f.entityId) : null;
  const sub = _factieSubtab(f.id);
  const paneel = (id, inhoud) => `
    <div class="factie-dm-paneel" data-factie="${esc(f.id)}" data-sub="${id}"${sub === id ? '' : ' hidden'}>${inhoud}</div>`;

  return `
    <div class="factie-venster">
      <div class="dm-subtab-nav">${_subtabNavHtml({
        items: _FACTIE_SUBTABS,
        actief: sub,
        klik: (id) => `window._factieSubtabKies('${esc(f.id)}','${id}')`,
        hulp: _FACTIE_SUBTAB_HULP[sub] || '',
      })}</div>

      ${paneel('algemeen', `
        <div class="dm-form-row">
          <label class="dm-form-label">Naam</label>
          <input class="dm-input" style="flex:1" placeholder="Naam" value="${esc(f.naam || '')}"
            oninput="window._factieEdit(${fi},'naam',this.value)">
        </div>
        <textarea class="dm-input" style="width:100%;margin-top:6px;min-height:80px;resize:vertical" placeholder="Beschrijving"
          oninput="window._factieEdit(${fi},'beschrijving',this.value)">${esc(f.beschrijving || '')}</textarea>
        ${_factieKaartVeld(fi, 'entityId', 'Organisatie', _factiesOrganisaties, f.entityId, 'Zoek het organisatiekaartje…')}
        ${_factieKaartVeld(fi, 'locatieEntityId', 'Locatie', _factiesLocaties, f.locatieEntityId, 'Waar zitten ze?')}
        ${_factieKaartVeld(fi, 'npcEntityId', 'Hoofd', _factiesPersonages, f.npcEntityId, 'Volgt uit de organisatie, of kies zelf…')}
        <div class="dm-form-row" style="margin-top:4px">
          <label class="dm-form-label">Begroeting (tafel)</label>
          <div class="dm-feature-row" style="gap:6px;flex:1;min-width:0">
            <select class="dm-select dm-input-sm" style="flex:1;min-width:0"
              onchange="window._factieEdit(${fi},'groetTafelId',this.value)">
              <option value="">— Geen begroeting —</option>
              ${(_tables || []).map(t => `<option value="${esc(t.id)}"${f.groetTafelId === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
            </select>
            <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieTafelNieuw(${fi})" title="Maak een tafel voor deze factie">${icon('plus')} Nieuw</button>
            <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieTafelBewerk(${fi})" title="Openen in het Tafels-tabblad">${icon('pencil')} Bewerken</button>
          </div>
        </div>`)}

      ${paneel('leden', `<div id="factie-leden-${fi}">${_ledenEditor(fi)}</div>`)}

      ${paneel('brief', _factieBriefHtml(fi, f, org))}

      ${paneel('rangen', `
        <div id="factie-rangen-${fi}"></div>
        <div class="dm-form-row"><button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieRangToevoegen(${fi})">${icon('plus')} Rang</button></div>`)}

      <div class="factie-venster-voet">
        <button class="dm-btn dm-btn-ghost" onclick="window._factieVerwijder(${fi})" title="Deze factie weghalen">${icon('trash')} Verwijderen</button>
        <span style="margin-left:auto;display:inline-flex;gap:6px">
          <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Sluiten</button>
          <button class="dm-btn dm-btn-primary" onclick="window._factieVensterOpslaan()">${icon('save')} Opslaan</button>
        </span>
      </div>
    </div>`;
}

// De uitnodigingsbrief kreeg hier zijn eigen kleine formulier, terwijl de post
// al een volwaardige heeft. Dezelfde velden in dezelfde volgorde dus: afzender,
// onderwerp, in-wereld datum, handschrift, briefhoofd, inhoud. Wat hier anders
// blijft is de afzender: die volgt het hoofd van de factie, want een uitnodiging
// van een gilde komt van iemand.
function _factieBriefHtml(fi, f, org) {
  const hoofd = f.npcEntityId ? _factiesPersonages.find(p => p.id === f.npcEntityId) : null;
  return `
    <div class="dm-form-row">
      <label class="dm-form-label">Afzender</label>
      <input class="dm-input" style="flex:1" placeholder="${esc(hoofd?.name || org?.name || f.naam || 'De factie')}"
        value="${esc(f.briefAfzender || '')}"
        title="Leeg = het hoofd van de factie, of anders de factie zelf"
        oninput="window._factieEdit(${fi},'briefAfzender',this.value)">
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Onderwerp</label>
      <input class="dm-input" style="flex:1" placeholder="Een uitnodiging"
        value="${esc(f.uitnodigingTitel || '')}" oninput="window._factieEdit(${fi},'uitnodigingTitel',this.value)">
      <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieUitnodigingSjabloon(${fi})" title="Standaard-sjabloon invullen">${icon('refresh-cw')} Sjabloon</button>
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Datum (in de spelwereld)</label>
      <input class="dm-input" style="flex:1" placeholder="bijv. 4 Grasmaand MDCCLXXII"
        value="${esc(f.briefDatum || '')}" oninput="window._factieEdit(${fi},'briefDatum',this.value)">
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Handschrift</label>
      <select class="dm-select" style="flex:1" onchange="window._factieEdit(${fi},'briefstijl',this.value)">
        ${(window.BRIEF_STIJLEN || [{ value: '', label: 'Standaard' }])
          .map(b => `<option value="${esc(b.value)}"${(f.briefstijl || '') === b.value ? ' selected' : ''}>${esc(b.value ? b.label : 'Standaard — oud handschrift')}</option>`).join('')}
      </select>
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Briefhoofd</label>
      <select class="dm-select" style="flex:1" onchange="window._factieEdit(${fi},'briefthema',this.value)">
        <option value=""${!f.briefthema ? ' selected' : ''}>Het zegel van de factie</option>
        ${[['ursula', 'Madame Ursula — lila brief'], ['gock', 'De Gock — logo &amp; typemachine'],
           ['tweespalt', 'De Tweespalt — haastig briefje'], ['heeren', 'De Heeren van de Nacht — schaduwbrief']]
          .map(([k, l]) => `<option value="${k}"${f.briefthema === k ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
    </div>
    <div class="dm-form-row" style="flex-direction:column;gap:4px;align-items:stretch">
      <label class="dm-form-label">Inhoud</label>
      <textarea id="factie-uitnodiging-${fi}" class="dm-input" style="width:100%;min-height:150px;resize:vertical;font-family:'IM Fell English',serif"
        placeholder="Schrijf hier de uitnodiging, of klik op Sjabloon…"
        oninput="window._factieEdit(${fi},'uitnodiging',this.value)">${esc(f.uitnodiging || '')}</textarea>
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Kleur van de lak</label>
      <div class="factie-stijl-picker">
        ${_FACTIE_STIJLEN.map(st => `
          <button type="button" class="factie-stijl-btn${(f.stijl || '') === st.id ? ' factie-stijl-btn--actief' : ''}"
            style="--zegel:${st.hex}" title="Het lakzegel en de randen van de brief in ${esc(st.label.toLowerCase())}"
            onclick="window._factieStijlKies(${fi},'${st.id}',this)">
            <span class="factie-stijl-zegel">${icon(_factieEmbleemLokaal(f, org))}</span>
            <span class="factie-stijl-naam">${esc(st.label)}</span>
          </button>`).join('')}
      </div>
    </div>`;
}

window._factieVensterOpslaan = async () => {
  await window._factiesSave();
  window.app.closeModal();
};

window._factieVerwijder = (fi) => {
  const f = _factiesDraft[fi];
  if (!f) return;
  if (!confirm(`"${f.naam}" weghalen? Renown en rangen van je party's gaan mee.`)) return;
  _factiesDraft.splice(fi, 1);
  window.app.closeModal();
  window._factiesSave();
};

function _renderFactiesDM() {
  const el = _tabEl('facties');
  if (!el) return;

  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-section-label">${esc(window._factiesLabel())}<span class="dm-sectie-hulp">${helpBtn('dm_facties')}</span></div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="facties-label">Naam</label>
        <input id="facties-label" class="dm-input" maxlength="40"
          value="${esc(window.app?.state?.meta?.factiesLabel || '')}"
          placeholder="Facties &amp; Aanzien"
          onchange="window.dmPanel.factiesLabelSave(this.value)">
      </div>
      ${_factiesDraft.map((f, fi) => {
        const live = _factiesLiveData.find(x => x.id === f.id) || {};
        const renown = live.renown ?? 0;
        const zichtbaar = live.zichtbaar ?? false;
        const rangNaam = live.rang?.naam || 'Buitenstaander';
        // `unlocks` is de lijst; `boons` stuurt de server alleen nog mee voor
        // oudere clients. Tel dus de unlocks, anders blijft de teller op nul
        // staan zodra een rang iets anders geeft dan een voorwerp.
        const boonGegeven = (live.ladder || []).filter(r => r.bereikt && r.index > 0)
          .flatMap(r => (r.unlocks?.length ? r.unlocks : (r.boons || [])));
        const _org = f.entityId ? _factiesOrganisaties.find(o => o.id === f.entityId) : null;
        return `
        <div class="factie-dm-kaart" id="factie-dm-kaart-${f.id}">
          <div class="factie-dm-kaart-header">
            <button id="factie-dm-oog-${esc(f.id)}" class="factie-dm-oog${zichtbaar ? ' factie-dm-oog--aan' : ''}" onclick="window._factieReveal('${escArg(f.id)}')" title="${zichtbaar ? 'Verberg factie' : 'Onthul factie voor spelers'}">
              ${zichtbaar ? icon('eye') : icon('eye-off')}
            </button>
            <span class="factie-embleem-teken factie-dm-embleem">${icon(_factieEmbleemLokaal(f, _org))}</span>
            <span class="factie-dm-naam">${esc(f.naam)}</span>
            <span id="factie-dm-badge-${esc(f.id)}" class="factie-dm-renown-badge">renown: ${renown} | ${esc(rangNaam)}</span>
          </div>
          <!-- In de lijst staat wat je aan tafel aanraakt: onthullen, renown
               toekennen, een uitnodiging sturen. Alle instellingen — kaartjes,
               leden, brief, rangen — zitten achter Bewerken, in een eigen
               venster. Ze stonden hier in een uitklap en dat werd een blad vol
               velden waar je de stand niet meer in terugvond. -->
          <div class="factie-dm-renown-knoppen">
            <label class="dm-hint factie-renown-invoer">
              <input class="dm-input dm-input-sm" type="number" id="factie-renown-${esc(f.id)}"
                placeholder="0" title="Hoeveel renown erbij? Een min-getal haalt eraf."
                onkeydown="if(event.key==='Enter'){event.preventDefault();window._factieRenownVeld('${escArg(f.id)}');}">
              renown
            </label>
            <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieRenownVeld('${escArg(f.id)}')"
              title="Toekennen">${icon('check')} Toekennen</button>
            ${boonGegeven.length ? `<span class="factie-dm-boon-label">${icon('check-circle')} ${boonGegeven.length} gunst${boonGegeven.length > 1 ? 'en' : ''} uitgedeeld</span>` : ''}
            <span style="margin-left:auto;display:inline-flex;gap:6px">
              <!-- Een uitnodiging is een kennismaking: hij is weg zodra hij de
                   deur uit is, én zodra de party al aanzien heeft opgebouwd.
                   Wie al renown heeft kent deze factie allang — dan is "stel je
                   voor" een brief die te laat komt. -->
              ${live.uitgenodigd || renown > 0
                ? `<span class="dm-hint factie-dm-uitgenodigd" title="${live.uitgenodigd ? 'Deze party heeft de uitnodiging al gehad' : 'Deze party heeft al aanzien bij deze factie'}">${icon('mail')} ${live.uitgenodigd ? 'Uitgenodigd' : 'Kennen elkaar al'}</span>`
                : `<button class="dm-btn dm-btn-primary dm-btn-sm factie-dm-uitnodiging"
                     onclick="window._factieStuurUitnodiging('${escArg(f.id)}')"
                     title="Onthul de factie voor de actieve groep én bezorg elke speler een verzegelde uitnodigingsbrief">
                     ${icon('mail')} Stuur uitnodiging</button>`}
              <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieBewerk(${fi})"
                title="Kaartjes, leden, brief en rangen">${icon('pencil')} Bewerken</button>
            </span>
          </div>
        </div>`; }).join('')}
      <div class="dm-form-row" style="margin-top:10px;gap:8px">
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieNieuw()">${icon('plus')} Nieuwe factie</button>
      </div>
    </div>`;
  _factiesDraft.forEach((_, fi) => _renderFactieRangen(fi));
};

// ── Wat een rang oplevert ────────────────────────────────────────────────────
// De server kent vijf soorten en deed er ook echt iets mee; de editor kon er
// maar één maken (een voorwerp). Vandaar één rij met een typekeuze ervoor, en
// daarachter precies de velden die bij dát type horen — niet vijf velden waarvan
// er vier leeg blijven.
const _UNLOCK_SOORTEN = [
  { id: 'tekst',    label: 'Afspraak',  icoon: 'scroll-text', uitleg: 'Een regel die in hun boedel komt: onderdak, een korting, vrije doorgang.' },
  { id: 'voorwerp', label: 'Voorwerp',  icoon: 'package',     uitleg: 'Het kaartje komt echt in hun bezit, met het aantal dat je erbij zet.' },
  { id: 'verkoper', label: 'Winkel',    icoon: 'store',       uitleg: 'Deze winkel gaat open voor de party: hij verschijnt op de Markt en ze kunnen er kopen.' },
  { id: 'metgezel', label: 'Hulp',      icoon: 'users',       uitleg: 'Iemand die ze mogen inroepen — niet iemand die er voortaan is. Met een duur en een rustpauze.' },
  { id: 'titel',    label: 'Titel',     icoon: 'star',        uitleg: 'Een titel die bij de speler verschijnt zodra hij de rang haalt.' },
];

// Een winkel hangt aan een locatie of aan een verkoper; allebei mag hier.
function _unlockLijst(type) {
  if (type === 'voorwerp') return _factiesVoorwerpen;
  if (type === 'metgezel') return _factiesPersonages;
  if (type === 'verkoper') return [..._factiesLocaties, ..._factiesPersonages];
  return [];
}

function _unlockRijHtml(fi, i, bi, u) {
  const type = _UNLOCK_SOORTEN.some(x => x.id === u.type) ? u.type : 'tekst';
  const soort = _UNLOCK_SOORTEN.find(x => x.id === type);
  const lijst = _unlockLijst(type);
  const dlId  = `unlock-dl-${fi}-${i}-${bi}`;
  const naamVanKaartje = (lijst.find(e => e.id === u.entityId)?.name) || '';
  const zet = (veld) => `window._factieUnlockEdit(${fi},${i},${bi},'${veld}',this.value)`;

  const velden = type === 'titel'
    ? `<input class="dm-input dm-input-sm" style="flex:1" placeholder="Gezel van het gilde"
         value="${esc(u.titel || '')}" oninput="${zet('titel')}">`
    : type === 'tekst'
      ? `<input class="dm-input dm-input-sm" style="width:150px" placeholder="Waarvoor?"
           value="${esc(u.naam || '')}" oninput="${zet('naam')}">
         <input class="dm-input dm-input-sm" style="flex:1" placeholder="Wat spreken jullie af?"
           value="${esc(u.tekst || '')}" oninput="${zet('tekst')}">`
      : `<input class="dm-input dm-input-sm" style="flex:1" list="${dlId}" autocomplete="off"
           placeholder="${type === 'voorwerp' ? 'Zoek een voorwerp\u2026' : type === 'verkoper' ? 'Zoek de winkel of verkoper\u2026' : 'Zoek wie ze mogen roepen\u2026'}"
           value="${esc(naamVanKaartje)}" onchange="window._factieUnlockKaartje(${fi},${i},${bi},this.value)">
         <datalist id="${dlId}">${[...lijst].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'))
           .map(e => `<option value="${esc(e.name || '')}"></option>`).join('')}</datalist>
         ${type === 'voorwerp' ? `
           <input class="dm-input dm-input-sm" type="number" min="1" style="width:56px" title="Hoeveel?"
             value="${parseInt(u.aantal) || 1}" onchange="${zet('aantal')}">` : ''}
         ${type === 'metgezel' ? `
           <select class="dm-select dm-input-sm" style="width:130px" title="Hoe lang blijft hij?" onchange="${zet('duur')}">
             ${[['langeRust', 'tot de lange rust'], ['korteRust', 'tot de korte rust'], ['akte', 'de hele akte']]
               .map(([k, l]) => `<option value="${k}"${(u.duur || 'langeRust') === k ? ' selected' : ''}>${l}</option>`).join('')}
           </select>
           <select class="dm-select dm-input-sm" style="width:130px" title="Wanneer mogen ze hem weer roepen?" onchange="${zet('cooldown')}">
             ${[['akte', 'één keer per akte'], ['langeRust', 'na een lange rust']]
               .map(([k, l]) => `<option value="${k}"${(u.cooldown || 'akte') === k ? ' selected' : ''}>${l}</option>`).join('')}
           </select>` : ''}`;

  return `
    <div class="factie-unlock-rij">
      <select class="dm-select dm-input-sm factie-unlock-soort" title="${esc(soort?.uitleg || '')}"
        onchange="window._factieUnlockSoort(${fi},${i},${bi},this.value)">
        ${_UNLOCK_SOORTEN.map(so => `<option value="${so.id}"${so.id === type ? ' selected' : ''}>${esc(so.label)}</option>`).join('')}
      </select>
      ${velden}
      <button class="dm-btn dm-btn-ghost dm-btn-sm" title="Weghalen"
        onclick="window._factieUnlockVerwijder(${fi},${i},${bi})">${icon('trash')}</button>
    </div>`;
}

window._factieVereistEdit = (fi, i, veld, waarde) => {
  const r = _factiesDraft[fi]?.rangen?.[i];
  if (!r) return;
  (r.vereist ||= {})[veld] = waarde;
};

window._factieUnlockToevoegen = (fi, i) => {
  const r = _factiesDraft[fi]?.rangen?.[i];
  if (!r) return;
  (r.unlocks ||= []).push({ type: 'tekst', naam: '', tekst: '' });
  _renderFactieRangen(fi);
};
window._factieUnlockVerwijder = (fi, i, bi) => {
  _factiesDraft[fi]?.rangen?.[i]?.unlocks?.splice(bi, 1);
  _renderFactieRangen(fi);
};
window._factieUnlockEdit = (fi, i, bi, veld, waarde) => {
  const u = _factiesDraft[fi]?.rangen?.[i]?.unlocks?.[bi];
  if (u) u[veld] = waarde;
};
// Van soort wisselen gooit de velden van de vorige weg: een titel bewaren bij
// een voorwerp levert een halve gunst op die de server toch niet leest.
window._factieUnlockSoort = (fi, i, bi, type) => {
  const r = _factiesDraft[fi]?.rangen?.[i];
  if (!r?.unlocks?.[bi]) return;
  const oud = r.unlocks[bi];
  r.unlocks[bi] = type === 'metgezel'
    ? { type, naam: oud.naam || '', duur: 'langeRust', cooldown: 'akte' }
    : { type, naam: oud.naam || '' };
  _renderFactieRangen(fi);
};
window._factieUnlockKaartje = (fi, i, bi, naam) => {
  const u = _factiesDraft[fi]?.rangen?.[i]?.unlocks?.[bi];
  if (!u) return;
  const gezocht = (naam || '').trim().toLowerCase();
  const treffer = _unlockLijst(u.type).find(e => (e.name || '').toLowerCase() === gezocht);
  u.entityId = treffer?.id || '';
  // De naam van het kaartje is de naam van de gunst; zelf iets anders noemen mag
  // ook, maar dan heeft de DM dat al ingetikt.
  if (treffer && !u.naam) u.naam = '';
  _renderFactieRangen(fi);
};

function _renderFactieRangen(fi) {
  const wrap = document.getElementById(`factie-rangen-${fi}`);
  if (!wrap) return;
  const f = _factiesDraft[fi];
  // De drempel hoort bij de rang. Hij stond in een apart veld met komma's dat op
  // index moest matchen met deze lijst: haalde je er een rang tussenuit, dan
  // schoof de hele ladder een plek op zonder dat iets dat zei.
  const drempelVan = (r, i) => {
    const eigen = String(r?.renown ?? '').trim();
    if (eigen !== '') return parseInt(eigen) || 0;
    return [0, 1, 3, 10, 25, 50][i] ?? i;
  };

  wrap.innerHTML = (f.rangen || []).map((r, i) => `
    <div style="border:1px solid rgba(196,168,122,0.18);border-radius:6px;padding:6px;margin-bottom:6px">
      <div class="dm-form-row" style="gap:6px;align-items:center;margin-bottom:4px">
        <label class="dm-hint" style="white-space:nowrap;flex-shrink:0">vanaf
          <input class="dm-input dm-input-sm" type="number" min="0" style="width:64px;margin:0 4px"
            value="${drempelVan(r, i)}" title="Vanaf hoeveel renown geldt deze rang?"
            onchange="window._factieRangEdit(${fi},${i},'renown',this.value);window._renderFactieRangen(${fi})">
          renown</label>
        <!-- Renown alleen is niet altijd genoeg: het boek laat een gilde vanaf
             de derde trede ook karakterlevel en voltooide missies vragen. Die
             eisen horen naast de drempel te staan en niet onder de omschrijving:
             het zijn alle drie antwoorden op "wanneer geldt deze rang?". -->
        <label class="dm-hint factie-eis">level
          <input class="dm-input dm-input-sm" type="number" min="0" placeholder="—"
            value="${r.vereist?.level || ''}"
            title="Het hoogste level in de party; leeg = geen eis"
            onchange="window._factieVereistEdit(${fi},${i},'level',this.value)"></label>
        <label class="dm-hint factie-eis">missies
          <input class="dm-input dm-input-sm" type="number" min="0" placeholder="—"
            value="${r.vereist?.missies || ''}"
            title="Voltooide missies van déze factie; leeg = geen eis"
            onchange="window._factieVereistEdit(${fi},${i},'missies',this.value)"></label>
        <input class="dm-input factie-rangnaam" placeholder="Rangnaam" value="${esc(r.naam || '')}" oninput="window._factieRangEdit(${fi},${i},'naam',this.value)">
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieRangVerwijder(${fi},${i})" title="Verwijderen">${icon('trash')}</button>
      </div>
      <textarea class="dm-input" style="width:100%;min-height:48px;resize:vertical" placeholder="Voordelen / omschrijving" oninput="window._factieRangEdit(${fi},${i},'voordelen',this.value)">${esc(r.voordelen || '')}</textarea>
      <div class="factie-rang-gunsten">
        ${(r.unlocks || []).map((u, bi) => _unlockRijHtml(fi, i, bi, u)).join('')}
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._factieUnlockToevoegen(${fi},${i})">${icon('plus')} Wat levert deze rang op?</button>
      </div>
    </div>`).join('') || '<p class="dm-form-label" style="opacity:.6">Geen rangen.</p>';
};
// De rangrij roept hem aan na een wijziging aan de drempel: dan gaan ze meteen
// op volgorde staan, zodat je ziet wat je gemaakt hebt.
window._renderFactieRangen = (fi) => {
  const f = _factiesDraft[fi];
  if (f?.rangen) {
    f.rangen = f.rangen
      .map((r, i) => ({ ...r, renown: String(r.renown ?? '').trim() !== '' ? parseInt(r.renown) || 0 : ([0,1,3,10,25,50][i] ?? i) }))
      .sort((a, b) => a.renown - b.renown);
  }
  _renderFactieRangen(fi);
};

window._factieEdit = (fi, field, v) => { const f = _factiesDraft[fi]; if (f) f[field] = v; };

// ── Factie-leden bewerken ──


// Wie er lid is, staat op het organisatiekaartje: de betrokkenenlijst die daar
// het organogram tekent. Hier staat alleen wat de factie eraan toevoegt — de
// **rang**. Een rol zegt wat je doet, een rang hoe hoog je staat.
//
// Een factie zonder organisatiekaartje houdt haar eigen lijstje; dan is er
// niets om uit te lezen.
function _ledenEditor(fi) {
  const f = _factiesDraft[fi] || {};
  const org = f.entityId ? _factiesOrganisaties.find(o => o.id === f.entityId) : null;
  if (!org) {
    return `<p class="dm-hint">De leden komen uit het **organogram** van het organisatiekaartje.
      Koppel er een bij <em>Algemeen</em>, dan staat wie erbij hoort hier vanzelf.</p>`;
  }
  return _ledenUitKaartHtml(f, org);
}

// Geen tweede ledenlijst meer. Het organogram op het organisatiekaartje zegt al
// wie erbij hoort, wat hun rol is en onder wie ze vallen — dat hier nog eens
// overtypen met een eigen rangveld gaf twee lijsten voor één vraag, en ze liepen
// uit elkaar. Dit is een spiegel: je leest hem, je bewerkt hem op het kaartje.
function _ledenUitKaartHtml(f, org) {
  let betr = org.data?.betrokkenen;
  if (typeof betr === 'string') { try { betr = JSON.parse(betr); } catch { betr = []; } }
  const rijen = (Array.isArray(betr) ? betr : []).filter(r => r && (r.naam || r.id));

  // Dezelfde boom als op het kaartje zelf, niet een tweede weergave ernaast:
  // het organogram laat in één blik zien wie onder wie valt, en dat is precies
  // wat je hier komt halen. De knop eronder brengt je naar de plek om het te
  // veranderen — verder geen uitleg, het plaatje spreekt.
  const naarKaartje = `<div class="dm-form-row" style="margin-top:8px">
    <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm"
      onclick="window._openDetail('organisaties','${escArg(org.id)}')">${icon('pencil')} Bewerken op ${esc(org.name)}</button>
  </div>`;

  if (!rijen.length) {
    return `<p class="dm-hint">Nog niemand op het kaartje van ${esc(org.name)}.</p>` + naarKaartje;
  }
  return (window._organogramHtml?.(rijen, null) ?? '') + naarKaartje;
}

window._factieStijlKies = (fi, stijl, btn) => {
  window._factieEdit(fi, 'stijl', stijl);
  btn.closest('.factie-stijl-picker')?.querySelectorAll('.factie-stijl-btn')
    .forEach(b => b.classList.remove('factie-stijl-btn--actief'));
  btn.classList.add('factie-stijl-btn--actief');
};

// De zes treden van de ladder horen er meteen te staan.
//
// Een nieuwe factie begon met **nul** rangen terwijl de drempels wél op
// 0,1,3,10,25,50 stonden: je moest zes keer op "rang toevoegen" drukken voordat
// de ladder klopte. Dat was precies het werk dat de weggehaalde
// FACTIES_DEFAULT je uit handen nam — alleen dan mét de druïden van Grisburgh
// erbij. Dit is het generieke deel: de structuur, niet de inhoud.
// Alleen trede 0 heeft een naam, want die beschrijft de mechaniek (je bent nog
// geen lid) en niet de campagne.
const _FACTIE_LADDER = () => [0, 1, 3, 10, 25, 50].map((renown, i) => ({
  naam: i === 0 ? 'Buitenstaander' : '', renown, voordelen: '', unlocks: [],
}));

window._factieNieuw = () => {
  _factiesDraft.push({ id: 'factie_' + Date.now(), naam: 'Nieuwe factie', embleem: 'landmark', beschrijving: '', stijl: '', rangen: _FACTIE_LADDER() });
  _renderFactiesDM();
  // Meteen het venster open: een nieuwe factie heet "Nieuwe factie" en heeft
  // verder niets, dus daar valt in de lijst niets aan te zien.
  window._factieBewerk(_factiesDraft.length - 1);
};
window._factieRangEdit = (fi, i, field, v) => { const r = _factiesDraft[fi]?.rangen?.[i]; if (r) r[field] = v; };
window._factieRangToevoegen = (fi) => {
  const rangen = _factiesDraft[fi]?.rangen;
  if (!rangen) return;
  // Renown is verplicht, dus vul hem meteen: boven de hoogste die er staat.
  const hoogste = rangen.reduce((n, r) => Math.max(n, parseInt(r.renown) || 0), 0);
  rangen.push({ naam: '', renown: hoogste + 1, voordelen: '', unlocks: [] });
  _renderFactieRangen(fi);
};
window._factieRangVerwijder = (fi, i) => { _factiesDraft[fi]?.rangen.splice(i, 1); _renderFactieRangen(fi); };

window._factieReveal = async (id) => {
  try {
    const res = await api.factieReveal(id);
    // Directe DOM-update — accordion blijft open
    const btn = document.getElementById(`factie-dm-oog-${id}`);
    if (btn) {
      const nu = res.zichtbaar;
      btn.className = `factie-dm-oog${nu ? ' factie-dm-oog--aan' : ''}`;
      btn.title = nu ? 'Verberg factie voor spelers' : 'Onthul factie voor spelers';
      btn.innerHTML = nu ? icon('eye') : icon('eye-off');
    }
    const live = _factiesLiveData.find(f => f.id === id);
    if (live) live.zichtbaar = res.zichtbaar;
  } catch (e) { alert('Fout: ' + e.message); }
};

// Uit het veld ernaast; leeg of nul doet niets.
window._factieRenownVeld = (id) => {
  const veld = document.getElementById(`factie-renown-${id}`);
  const delta = parseInt(veld?.value, 10);
  if (!delta) return;
  if (veld) veld.value = '';
  window._factieRenown(id, delta);
};

window._factieRenown = async (id, delta) => {
  try {
    const res = await api.factieRenown(id, delta);
    // Directe DOM-update renown-badge — accordion blijft open
    const badge = document.getElementById(`factie-dm-badge-${id}`);
    if (badge) {
      // Rang lokaal uitrekenen: elke rang draagt zijn eigen drempel.
      const f = _factiesDraft.find(x => x.id === id);
      const rangen = f?.rangen || [];
      let idx = 0;
      rangen.forEach((r, i) => {
        const drempel = String(r.renown ?? '').trim() !== '' ? parseInt(r.renown) || 0 : ([0,1,3,10,25,50][i] ?? i);
        if (res.renown >= drempel) idx = i;
      });
      const rangNaam = rangen[Math.min(idx, rangen.length - 1)]?.naam || 'Buitenstaander';
      badge.textContent = `renown: ${res.renown} | ${rangNaam}`;
    }
    // Aan één rang kunnen meerdere dingen hangen: een winkel die opengaat, een
    // voorwerp dat overgaat, een afspraak erbij. De melding keek alleen naar
    // `boons` (de afspraken), dus een rang die "winkel open + zwaard" gaf zei
    // helemaal niets — precies de combinatie waarvan je wil weten dát hij liep.
    const _delen = [];
    if (res.winkelsOpen?.length) _delen.push(`${res.winkelsOpen.join(', ')} ${res.winkelsOpen.length > 1 ? 'gingen' : 'ging'} open`);
    if (res.voorwerpen?.length)  _delen.push(res.voorwerpen.join(', '));
    if (res.boons > 0)           _delen.push(`${res.boons} afspra${res.boons > 1 ? 'ken' : 'ak'}`);
    if (_delen.length) {
      const kaart = document.getElementById(`factie-dm-kaart-${id}`);
      if (kaart) {
        const notif = document.createElement('div');
        notif.className = 'factie-dm-rang-bereikt';
        notif.textContent = `Rang bereikt — ${_delen.join(' · ')}`;
        kaart.appendChild(notif);
        setTimeout(() => notif.remove(), 6000);
      }
    }
    const live = _factiesLiveData.find(f => f.id === id);
    if (live) live.renown = res.renown;
  } catch (e) { alert('Fout: ' + e.message); }
};

window._factieSetRang = async (id, rang) => {
  try { await api.factieSetRang(id, parseInt(rang)); }
  catch (e) { alert(e.message); }
};
function _factiesPayload() {
  return _factiesDraft.map(f => ({
    id: f.id, naam: (f.naam || '').trim(), embleem: (f.embleem || 'landmark').trim(),
    stijl: (f.stijl || '').trim(), beschrijving: (f.beschrijving || '').trim(),
    entityId: (f.entityId || '').trim() || null,
    locatieEntityId: (f.locatieEntityId || '').trim() || null,
    npcEntityId: (f.npcEntityId || '').trim() || null,
    npcGreet: (f.npcGreet || '').trim(),
    groetTafelId: (f.groetTafelId || '').trim(),
    ledenRang: f.ledenRang || {},
    briefstijl: (f.briefstijl || '').trim(),
    leden: (f.leden || []).filter(l => l && l.entityId)
      .map(l => ({ entityId: String(l.entityId).trim(), rang: (l.rang || '').trim() })),
    uitnodiging: (f.uitnodiging || '').trim(),
    uitnodigingTitel: (f.uitnodigingTitel || '').trim(),
    briefAfzender: (f.briefAfzender || '').trim(),
    briefDatum: (f.briefDatum || '').trim(),
    briefthema: (f.briefthema || '').trim(),
    rangen: (f.rangen || []).filter(r => (r.naam || '').trim()).map((r, i) => ({
      naam: r.naam.trim(),
      renown: String(r.renown ?? '').trim() !== '' ? parseInt(r.renown) || 0 : ([0,1,3,10,25,50][i] ?? i),
      voordelen: (r.voordelen || '').trim(),
      vereist: {
        level:   Math.max(0, parseInt(r.vereist?.level)   || 0),
        missies: Math.max(0, parseInt(r.vereist?.missies) || 0),
      },
      unlocks: (r.unlocks || [])
        .map(u => {
          const uit = { type: _UNLOCK_SOORTEN.some(x => x.id === u.type) ? u.type : 'tekst' };
          for (const veld of ['entityId', 'naam', 'tekst', 'titel', 'duur', 'cooldown']) {
            if ((u[veld] || '').toString().trim()) uit[veld] = String(u[veld]).trim();
          }
          if (u.type === 'voorwerp' && parseInt(u.aantal) > 1) uit.aantal = parseInt(u.aantal);
          return uit;
        })
        .filter(u => u.entityId || u.naam || u.tekst || u.titel),
    })),
  }));
}
window._factiesSave = async () => {
  try { await api.saveFactiesConfig(_factiesPayload()); await _renderFactiesSettings(); }
  catch (e) { alert('Opslaan mislukt: ' + e.message); }
};

// Vul de uitnodiging-textarea met een standaard-sjabloon uit de factiedata.
window._factieUitnodigingSjabloon = (fi) => {
  const f = _factiesDraft[fi]; if (!f) return;
  const npc = _factiesPersonages.find(p => p.id === f.npcEntityId);
  const afzender = npc?.name || f.naam || 'de factie';
  const loc = _factiesLocaties.find(l => l.id === f.locatieEntityId);
  const waar = loc ? ` Kom langs in **${loc.name}**.` : '';
  const greet = (f.npcGreet || '').trim() ? `\n\n_"${f.npcGreet.trim()}"_` : '';
  const tekst = `Geachte avonturier,\n\nUw daden in ${window._campagneNaam?.() || 'deze streek'} zijn ons niet ontgaan. **${f.naam}** nodigt u uit om kennis te maken.${waar} Wij menen dat een verbond ons beiden tot voordeel kan strekken.${greet}\n\nMet achting,\n${afzender}`;
  f.uitnodiging = tekst;
  const ta = document.getElementById(`factie-uitnodiging-${fi}`);
  if (ta) ta.value = tekst;
  if (!(f.uitnodigingTitel || '').trim()) {
    f.uitnodigingTitel = 'Een uitnodiging';
    const ti = ta?.closest('details')?.querySelector('input[placeholder^="Titel van de brief"]');
    if (ti) ti.value = f.uitnodigingTitel;
  }
};

// Bewaar de config én verstuur de verzegelde uitnodiging naar de actieve groep.
window._factieStuurUitnodiging = async (id) => {
  const naam = (_factiesDraft.find(f => f.id === id)?.naam || 'deze factie').trim();
  if (!confirm(`Stuur de verzegelde uitnodiging van "${naam}" naar alle spelers in de actieve groep?\n\nDe factie wordt hiermee onthuld.`)) return;
  try {
    await api.saveFactiesConfig(_factiesPayload());        // bewaar de laatste brieftekst
    const res = await api.factieUitnodiging(id);
    const live = _factiesLiveData.find(f => f.id === id);
    if (live) live.zichtbaar = true;
    const btn = document.getElementById(`factie-dm-oog-${id}`);
    if (btn) { btn.className = 'factie-dm-oog factie-dm-oog--aan'; btn.innerHTML = icon('eye'); btn.title = 'Verberg factie voor spelers'; }
    _showToast(`${icon('mail')} Verzegelde uitnodiging bezorgd bij ${res.bezorgd} speler${res.bezorgd === 1 ? '' : 's'}.`);
  } catch (e) { alert('Versturen mislukt: ' + e.message); }
};

// De beursknoppen dragen hun party mee. Ze stonden op de actieve groep met
// vaste veld-id's, en dan kan er maar één beurs op het scherm staan.
window.dmPanel.beursToggle = async (gid) => {
  try {
    await api.togglePartyCurrency(gid);
    await _partyKaartVul(gid);
  } catch (err) { alert('Fout: ' + err.message); }
};

window.dmPanel.beursOpslaan = async (gid) => {
  const num = (k) => Math.max(0, parseInt(document.getElementById(`beurs-${k}-${gid}`)?.value) || 0);
  const status = document.getElementById(`beurs-status-${gid}`);
  try {
    await api.patchPartyCurrency({ groep: gid, fl: num('fl'), kn: num('kn'), cl: num('cl') });
    // Niet hertekenen: dan verdween de melding meteen weer, en dat was precies
    // waarom het leek alsof er niets gebeurde. De velden staan al goed.
    if (status) {
      status.textContent = '✓ Saldo bijgewerkt';
      status.className = 'bericht-status bericht-status--ok';
      status.classList.remove('hidden');
      setTimeout(() => status.classList.add('hidden'), 3000);
    }
  } catch (err) {
    if (status) {
      status.textContent = 'Fout: ' + err.message;
      status.className = 'bericht-status bericht-status--err';
      status.classList.remove('hidden');
    } else alert('Fout: ' + err.message);
  }
};

// ── Geluiden ──────────────────────────────────────────────────────────────────

let _sndOpenPid = null;   // welk speler-panel is momenteel open
let _geluidenSubtab = 'decors';   // Decors | Standaardgeluiden | Spelers

// Wisselen zonder hertekenen: de uploadvelden en open speler-panelen blijven
// dan staan zoals je ze had.
function _geluidenSubtabKies(id) {
  if (!['decors', 'standaard', 'spelers'].includes(id)) return;
  _geluidenSubtab = id;
  document.querySelectorAll('.dm-geluiden-paneel').forEach(el => { el.hidden = el.dataset.sub !== id; });
  document.querySelectorAll('.dm-tab-content[data-tab="geluiden"] .dm-subtab-nav [data-subtab], #dm-geluiden-content .dm-subtab-nav [data-subtab]')
    .forEach(b => b.classList.toggle('active', b.dataset.subtab === id));
  const hulp = document.querySelector('#dm-geluiden-content .dm-subtab-hulp');
  if (hulp) hulp.innerHTML = window._heeftHelp?.(`dm_geluiden_${id}`) ? (window._helpBtn?.(`dm_geluiden_${id}`) ?? '') : '';
}

// Helpers shared across all Geluiden actions
async function _sndPatch(body) {
  await fetch('/api/sounds', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  window.soundManager?.reloadSounds();
};

// Geluid kiezen gaat via de mediabibliotheek, net als een afbeelding.
//
// Elke rij had een eigen `<input type=file>`: daarmee kon je alleen uploaden,
// nooit iets hergebruiken — en wilde je hetzelfde kampvuur onder twee diensten,
// dan stond het twee keer op de server. De picker kan allebei (kiezen uit wat
// er is, of ter plekke uploaden) en registreert het bestand meteen onder een
// leesbare naam, zodat je later ziet wat je hebt.
function _sndKies(suggestie, klaar) {
  if (!window.mediaPicker?.open) return;   // picker niet geladen: dan gebeurt er niets
  window.mediaPicker.open({
    type: 'audio',
    suggestedName: suggestie,
    onSelect: (fileId) => klaar(fileId),
  });
}

// Een knop die de picker opent. Overal dezelfde vorm; `gezet` bepaalt of er
// "Kies geluid" of "Vervang" staat, want dat is het verschil dat je wilt zien.
function _sndKiesKnop(aanroep, gezet) {
  return `<button class="dm-btn dm-btn-sm ${gezet ? 'dm-btn-ghost' : 'dm-btn-primary'}"
    onclick="${aanroep}" title="Kies een geluid uit de mediabibliotheek of upload er een">
    ${icon(gezet ? 'refresh-cw' : 'plus')} ${gezet ? 'Vervang' : 'Kies geluid'}</button>`;
}

async function _sndUploadFile(file) {
  const id = `snd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const fd = new FormData();
  fd.append('file', file);
  const r = await fetch(`/api/files/${id}`, { method: 'POST', body: fd });
  if (!r.ok) {
    // Upload geweigerd (bv. niet-toegestaan formaat). Geen dode fileId teruggeven —
    // anders toont de rij "✓ Ingesteld" terwijl er geen bestand op schijf staat.
    let msg = 'Upload mislukt';
    try { msg = (await r.json()).error || msg; } catch { /* geen json */ }
    window.app?._tsToast?.(`${window.icon?.('alert-triangle') || ''} ${msg} (${file.name})`)
      ?? alert(`${msg}\n\n${file.name}`);
    return null;
  }
  return id;
};

async function _sndGetData() {
  const r = await fetch('/api/sounds');
  return r.ok ? r.json() : { standard: { damage: null, healing: null, win: null, loss: null }, emotes: {} };
};

function _sndPlayerData(sounds, pid) {
  const raw = sounds.emotes?.[pid];
  // Support both old flat-array format and new {library, selected} format
  if (!raw || Array.isArray(raw)) return { library: [], selected: [] };
  return { library: raw.library || [], selected: raw.selected || [] };
};

// ── Ambiance broadcast (feature #2) — module-scope zodat ook de regie-balk
// de scènes kan tonen/bedienen, niet alleen de Geluiden-tab. ──
let _ambCache = { scenes: [], actief: null };
async function _refreshAmbCache() {
  try {
    const sd = await _sndGetData();
    _ambCache = { scenes: sd.ambiance?.scenes || [], actief: sd.ambiance?.actief || null };
  } catch { /* houd oude cache */ }
}
async function _ambBroadcast(actief) {
  await fetch('/api/sounds/ambiance', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actief }),
  });
  await _refreshAmbCache();
}
window._ambPlay = async (id) => { await _ambBroadcast(id);   _renderGeluiden(); _renderRegieBalk(); };
window._ambStop = async ()   => { await _ambBroadcast(null); _renderGeluiden(); _renderRegieBalk(); };

async function _renderGeluiden() {
  // De effectrijen komen uit de catalogus; die is er bij het eerste bezoek aan
  // dit tabblad nog niet, want hij wordt pas opgehaald als je het sfeermenu
  // opent. Hier dus ook, en daarna tekenen.
  if (!_fxCatalogus) { try { await _fxCatalogusLaden(); } catch { _fxCatalogus = []; } }

  const el = document.getElementById('dm-geluiden-content');
  if (!el) return;

  let sounds     = { standard: { damage: null, healing: null, win: null, loss: null, nextRound: null, nextTurn: null }, emotes: {}, playerTurn: {} };
  let personages = [];
  try {
    [sounds, personages] = await Promise.all([
      _sndGetData(),
      api.listEntities('personages'),
    ]);
  } catch { /* ok */ }

  // Only player characters
  const spelers = personages.filter(p => p.subtype === 'speler');

  const STANDARD_SLOTS = [
    { key: 'damage',    label: `${icon('sword')} Schade`          },
    { key: 'healing',   label: `${icon('heart')} Healing`         },
    { key: 'win',       label: `${icon('star')} Winst`            },
    { key: 'loss',      label: `${icon('skull')} Verlies`         },
    { key: 'nextRound', label: `${icon('zap')} Volgende ronde`    },
    { key: 'nextTurn',  label: `${icon('play')} Volgende beurt (standaard)` },
  ];

  // Eén rij voor elke plek waar een geluid kan staan. Drie standen: van de app (de
  // gemaakte klank), van jou (een bestand) of stil. Is er voor deze plek niets
  // gemaakt, dan blijven er twee over.
  const weg = new Set(sounds._ontbreekt || []);
  const rij = (blok, key, label, kies, titel = '', proef = window.soundManager?.gemaakt?.(blok, key) || '') => {
    const id = sounds[blok]?.[key], arg = `'${blok}','${escArg(key)}'`;
    const knop = (doe, teken, tip) => `<button class="dm-btn dm-btn-sm dm-btn-ghost" title="${tip}" aria-label="${tip}" onclick="${doe}">${teken}</button>`;
    const terug = proef ? 'Terug naar de klank van de app' : 'Weghalen';
    const wat = id === 'stil' ? `<span class="dm-sound-empty">Stil</span>${knop(`window._sndZet(${arg},null)`, icon('volume-2'), terug)}`
      : id && weg.has(`${blok}.${key}`) ? `<span class="dm-sound-missing" title="Dit bestand bestaat niet meer">Bestand weg</span>${knop(`window._sndZet(${arg},null)`, icon('x'), terug)}`
      : id ? `${knop(`window._sndPlay('${escArg(id)}', this)`, '▶', 'Beluister')}<span class="dm-sound-set">Eigen klank</span>${knop(`window._sndZet(${arg},null)`, icon('x'), terug)}`
      : proef ? `${knop(`window._sndProef('${escArg(proef)}', this)`, '▶', 'Beluister')}<span class="dm-sound-empty">Van de app</span>${knop(`window._sndZet(${arg},'stil')`, icon('volume-x'), 'Stil maken')}`
      : '<span class="dm-sound-empty">Geen geluid</span>';
    return `
      <div class="dm-sound-row${id && weg.has(`${blok}.${key}`) ? ' dm-sound-row--weg' : ''}">
        <span class="dm-sound-slot-label"${titel ? ` title="${esc(titel)}"` : ''}>${label}</span>
        <div class="dm-sound-controls">${wat}${_sndKiesKnop(kies, !!id && id !== 'stil')}</div>
      </div>`;
  };
  const standardRows = STANDARD_SLOTS.map(({ key, label }) => rij('standard', key, label, `window._sndKiesStd('${key}')`)).join('');

  const playerBlocks = spelers.map(p => {
    const { library } = _sndPlayerData(sounds, p.id);
    const turnFileId = sounds.playerTurn?.[p.id] || null;

    const turnRow = `
      <div class="dm-sound-row" style="margin-bottom:8px">
        <span class="dm-sound-slot-label">▶ Beurtgeluid</span>
        <div class="dm-sound-controls">
          ${turnFileId
            ? `<button class="dm-btn dm-btn-sm dm-btn-ghost" title="Testplay" onclick="window._sndPlay('${turnFileId}', this)">▶</button>
               <span class="dm-sound-set">✓ Ingesteld</span>
               <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._sndRemovePlayerTurn('${escArg(p.id)}')">${icon('x')}</button>`
            : `<span class="dm-sound-empty">Geen geluid</span>`}
          ${_sndKiesKnop(`window._sndKiesBeurt('${esc(p.id)}')`, !!turnFileId)}
        </div>
      </div>`;

    const libraryRows = library.map(item => {
      return `
        <div class="dm-sound-emote-item">
          <input class="dm-input dm-sound-emote-label" type="text"
            placeholder="Naam…" value="${esc(item.label || '')}"
            onchange="window._sndUpdateLabel('${escArg(p.id)}','${escArg(item.id)}',this.value)">
          <div class="dm-sound-controls">
            ${item.fileId
              ? `<button class="dm-btn dm-btn-sm dm-btn-ghost" title="Testplay" onclick="window._sndPlay('${escArg(item.fileId)}', this)">▶</button>
                 <span class="dm-sound-set">✓</span>
                 <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._sndClearFile('${escArg(p.id)}','${escArg(item.id)}')">${icon('x')}</button>`
              : `<span class="dm-sound-empty">Geen geluid</span>`}
            ${_sndKiesKnop(`window._sndKiesEmote('${esc(p.id)}','${esc(item.id)}')`, !!item.fileId)}
            <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window._sndDeleteEmote('${escArg(p.id)}','${escArg(item.id)}')" title="Deze emote verwijderen">${icon('trash')}</button>
          </div>
        </div>`;
    }).join('');

    const isOpen   = _sndOpenPid === p.id;

    return `
      <div class="dm-sound-player-dropdown" data-pid="${esc(p.id)}">
        <button class="dm-sound-player-summary" onclick="window._sndTogglePlayer('${escArg(p.id)}')">
          <span class="dm-sound-arrow">${isOpen ? '▼' : '▶'}</span>
          <span class="dm-sound-player-name">${esc(p.name)}</span>
          <span class="dm-sound-sel-badge">${library.length}/4 emotes</span>
        </button>
        <div class="dm-sound-player-body" ${isOpen ? '' : 'hidden'}>
          ${turnRow}
          ${library.length === 0
            ? `<p class="dm-hint" style="margin:0 0 8px">Nog geen emotes. Voeg er hieronder een toe (max. 4).</p>`
            : libraryRows}
          ${library.length < 4
            ? `<button class="dm-btn dm-btn-sm dm-btn-ghost" style="margin-top:6px"
                 onclick="window._sndAddEmote('${escArg(p.id)}')" title="Een emote toevoegen">${icon('plus')} Emote</button>`
            : `<p class="dm-hint" style="margin:6px 0 0;opacity:.6">Maximaal 4 emotes.</p>`}
        </div>
      </div>`;
  }).join('');

  const stdOpen  = _sndOpenPid === '__std__';
  const condOpen = _sndOpenPid === '__cond__';

  // Conditie-geluiden. Bewust een selectie van de meest dramatische conditions —
  // alle achttien zou een onwerkbaar lange lijst geven. De server accepteert de
  // volledige set (_CONDITION_SOUND_KEYS in routes/api.js), dus uitbreiden kan.
  // D&D-termen blijven Engels; alleen de toelichting is Nederlands.
  // Condities komen uit `conditions.js` — de enige lijst in de app. Hier stond
  // een eigen rijtje van tien, met iconen die elders allang vervangen waren
  // (`star` voor Stunned bijvoorbeeld, terwijl die in de app "favoriet"
  // betekent). Nu alle 36, in dezelfde volgorde en met dezelfde tekening als op
  // een token.
  const CONDITION_SLOTS = CONDITIONS.map(c => ({
    key: c.id,
    label: `${icon(COND_ICON[c.id]?.[0] || 'circle-dashed')} ${esc(c.label)}`,
  }));
  const conditionRows = CONDITION_SLOTS.map(({ key, label }) => rij('conditions', key, label, `window._sndKiesCond('${key}')`)).join('');
  // ── Geluidsdecors (ambiance, feature #2) ──
  const amb = sounds.ambiance || { scenes: [], actief: null, volume: 0.5 };
  const ambScenes = (amb.scenes || []).map(s => `
    <div class="dm-amb-scene${amb.actief === s.id ? ' dm-amb-scene--actief' : ''}">
      <input class="dm-amb-label" value="${esc(s.label || '')}" placeholder="Scènenaam"
        onchange="window._ambSetLabel('${escArg(s.id)}', this.value)">
      <div class="dm-amb-scene-actions">
        <button class="dm-btn dm-btn-sm dm-btn-ghost" title="Testplay (alleen jij)" onclick="window._sndPlay('${escArg(s.fileId)}', this)">▶</button>
        ${amb.actief === s.id
          ? `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._ambStop()">${icon('square')} Stop</button>`
          : `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._ambPlay('${escArg(s.id)}')">${icon('play')} Speel</button>`}
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._ambDelete('${escArg(s.id)}')" title="Verwijderen">${icon('trash')}</button>
      </div>
    </div>`).join('');
  const ambSection = `
    <div class="dm-sound-section">
      <div class="dm-sound-section-title">${icon('volume-2')} Geluidsdecors</div>
      <div class="dm-amb-volume">
        <span class="dm-form-label">Volume</span>
        <input type="range" min="0" max="1" step="0.05" value="${amb.volume ?? 0.5}"
          onchange="window._ambSetVolume(this.value)">
      </div>
      <div class="dm-amb-scenes">${ambScenes || '<p class="dm-hint" style="opacity:.6">Nog geen scènes — voeg er één toe.</p>'}</div>
      ${_sndKiesKnop('window._sndKiesDecor()', false)}
    </div>`;

  // ── Diensten-sfeerloops (lokaal per dienst/factie/rust) ──
  const svcRow = (key, label) => rij('serviceAmbiance', key, esc(label), `window._sndKiesDienst('${esc(key)}','${escJS(label)}')`);
  const _DIENSTEN = [
    { key: 'herberg', label: 'Herberg' }, { key: 'tempel', label: 'Tempels' },
    { key: 'tweespalt', label: 'Gokhuis' }, { key: 'gock', label: 'Detective' },
    { key: 'ursula', label: 'Waarzegger' }, { key: 'magizoo', label: 'Magizoöloog' },
    { key: 'woekeraar', label: 'Geldschieter' }, { key: 'markt', label: 'Markt' },
  ];
  const facties = window.app?.state?.meta?.facties || [];
  const _REST = [
    { key: 'rust-veld', label: 'Long Rest — buiten' }, { key: 'rust-herberg', label: 'Long Rest — herberg' },
    { key: 'rust-kort', label: 'Short Rest' },
  ];
  const svcSection = `
    <div class="dm-sound-section">
      <div class="dm-sound-section-title">${icon('volume-2')} Diensten<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_diensten')}</span></div>
      <div class="dm-sound-list">${_DIENSTEN.map(d => svcRow(d.key, d.label)).join('')}</div>
      <div class="dm-section-label" style="margin-top:10px">Facties<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_facties')}</span></div>
      <div class="dm-sound-list">${facties.length ? facties.map(f => svcRow('factie:' + f.id, f.naam || f.id)).join('') : '<p class="dm-hint" style="opacity:.6">Geen facties geconfigureerd.</p>'}</div>
    </div>`;

  // Eenmalige geluiden bij een moment: geen sfeerloop maar een korte klank die
  // één keer klinkt. Nu alleen de lootonthulling; hier kunnen er later meer bij.
  const momentRow = (key, label, uitleg) => rij('momenten', key, esc(label), `window._sndKiesMoment('${esc(key)}')`, uitleg);
  // Eenmalige klanken op een vast moment (buit, level-up) horen bij de
  // standaardgeluiden: ook die speelt de app zelf, zonder dat jij iets doet.
  const momentRijen = `
    ${momentRow('lootReveal', 'Loot onthullen', 'klinkt zodra de spelers de buit te zien krijgen')}
    ${momentRow('levelUp', 'Level omhoog', 'klinkt bij de speler die een level omhoog gaat, en op het tafelscherm')}
    ${momentRow('terugblik', 'Terugblik', 'speelt onder de terugblik op het tafelscherm')}
    ${momentRow('rage', 'Rage', 'de brul als een Barbarian in Rage gaat')}
    ${momentRow('gevechtOpening', 'Roll Initiative', 'de opening van een gevecht op het tafelscherm')}
    ${momentRow('genadeslag', 'How do you want to do this?', 'onder de beschrijving van de laatste klap, op het tafelscherm')}
    ${momentRow('aliasOnthuld', 'Een masker af', 'als twee kaartjes samenvallen: X is eigenlijk Y, op het tafelscherm')}`;

  // De klanken bij een tafelscherm-effect. Ze maken zichzelf in de browser, dus
  // hier staat niets leeg te wachten: wat je kiest vervángt de gemaakte klank.
  // De lijst komt uit de catalogus op de server, zodat een nieuw effect vanzelf
  // een rij krijgt. Alleen effecten die überhaupt geluid maken staan erbij.
  const fxRijen = (_fxCatalogus || []).filter(f => f.klank).map(f =>
    rij('momenten', 'fx-' + f.id, `${icon(f.icoon)} ${esc(f.label)}`, `window._sndKiesMoment('fx-${esc(f.id)}')`, `klinkt bij het effect ${f.label} op het tafelscherm`, 'fx:' + f.klank)).join('');

  // Wat blijft is de rust: dat is een loop die speelt zolang het rustscherm
  // staat, en dus sfeer.
  const momentSection = `
    <div class="dm-sound-section">
      <div class="dm-sound-section-title">${icon('moon')} Rust<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_rust')}</span></div>
      <div class="dm-sound-list">${_REST.map(r => svcRow(r.key, r.label)).join('')}</div>
    </div>`;

  // Drie tabjes in plaats van zes secties onder elkaar: wat je aan tafel
  // aanzet (decors, momenten, diensten), wat de app zelf afspeelt
  // (standaardgeluiden en condities) en wat per speler is ingesteld. Dezelfde
  // balk als Gevecht, Diensten en Instellingen.
  el.innerHTML = `
    <div class="dm-subtab-nav">${_subtabNavHtml({
      items: [
        { id: 'decors',   label: 'Decors',          icoon: 'volume-2' },
        { id: 'standaard', label: 'Standaardgeluiden', icoon: 'sparkles' },
        { id: 'spelers',  label: 'Spelers',         icoon: 'users' },
      ],
      actief: _geluidenSubtab,
      klik: (id) => `window.dmPanel.geluidenSubtab('${id}')`,
      hulp: `dm_geluiden_${_geluidenSubtab}`,
    })}</div>

    <div class="dm-geluiden-paneel" data-sub="decors"${_geluidenSubtab === 'decors' ? '' : ' hidden'}>
      ${ambSection}
      ${momentSection}
      ${svcSection}
    </div>

    <div class="dm-geluiden-paneel" data-sub="standaard"${_geluidenSubtab === 'standaard' ? '' : ' hidden'}>
      <div class="dm-sound-section">
        <div class="dm-sound-section-title">${icon('volume-2')} Vaste geluiden<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_standaard')}</span></div>
        <div class="dm-sound-list">${standardRows}${momentRijen}</div>
      </div>
      <div class="dm-sound-section">
        <div class="dm-sound-section-title">${icon('sparkles')} Condities<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_condities')}</span></div>
        <div class="dm-sound-list">${conditionRows}</div>
      </div>
      ${fxRijen ? `
      <div class="dm-sound-section">
        <div class="dm-sound-section-title">${icon('zap')} Tafelscherm-effecten<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_fx')}</span></div>
        <div class="dm-sound-list">${fxRijen}</div>
      </div>` : ''}
    </div>

    <div class="dm-geluiden-paneel" data-sub="spelers"${_geluidenSubtab === 'spelers' ? '' : ' hidden'}>
      <div class="dm-sound-section">
        <div class="dm-sound-section-title">${icon('users')} Spelersemotes<span class="dm-sectie-hulp">${helpBtn('dm_geluiden_spelers')}</span></div>
        ${spelers.length === 0
          ? `<p class="dm-hint" style="opacity:.6">Geen spelers-personages gevonden (subtype = speler).</p>`
          : playerBlocks}
      </div>
    </div>`;

  // ── Window-handlers ─────────────────────────────────────────────────────────

  window._sndTogglePlayer = (pid) => {
    _sndOpenPid = (_sndOpenPid === pid) ? null : pid;
    // Toggle zonder re-render: wissel zichtbaarheid direct
    document.querySelectorAll('.dm-sound-player-dropdown').forEach(el => {
      const p    = el.dataset.pid;
      const open = p === _sndOpenPid;
      el.querySelector('.dm-sound-player-body').hidden = !open;
      el.querySelector('.dm-sound-arrow').textContent  = open ? '▼' : '▶';
    });
  };

  // Testplay als start/stop-toggle, net als de voorbeeldknop in de akteregie.
  window._sndPlay = (fileId, btn) => {
    const herstel = () => { if (btn) { btn.textContent = '▶'; btn.title = 'Testplay'; } };
    const speelt = window.soundManager?.preview?.(fileId, herstel);
    if (btn) {
      if (speelt) { btn.textContent = '■'; btn.title = 'Stoppen'; }
      else herstel();
    }
  };

  // Een klank van de app. Een sfeer loopt door tot je nog eens drukt, of tot de knop weg is.
  let sfeerUit = null, sfeerKnop = null;
  window._sndProef = (soort, btn) => {
    const zelfde = sfeerKnop === btn;
    sfeerUit?.(); sfeerUit = null; if (sfeerKnop) sfeerKnop.textContent = '▶'; sfeerKnop = null;
    if (zelfde) return;
    sfeerUit = window.soundManager?.proef?.(soort) || null;
    if (!sfeerUit) return;
    sfeerKnop = btn; btn.textContent = '■';
    const stop = sfeerUit, wacht = setInterval(() => { if (sfeerUit !== stop) clearInterval(wacht); else if (!btn.offsetParent) { clearInterval(wacht); window._sndProef('', btn); } }, 500);
  };
  // Eén plek zet een geluid op een bestand, op stil, of terug naar de app.
  window._sndZet = async (blok, key, waarde) => {
    await _sndPatch({ [blok]: { [key]: waarde } });
    _renderGeluiden();
  };

  // ── Geluidsdecors (ambiance, feature #2) — scènebeheer ──
  // (_ambBroadcast / _ambPlay / _ambStop staan op module-scope, zie boven.)
  window._ambAddScene = async (input) => {
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    const sd  = await _sndGetData();
    const amb = sd.ambiance || { scenes: [], volume: 0.5 };
    const scene = { id: `amb_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
      label: file.name.replace(/\.[^.]+$/, ''), fileId };
    await _sndPatch({ ambiance: { scenes: [...(amb.scenes || []), scene], volume: amb.volume ?? 0.5 } });
    _renderGeluiden();
  };
  window._ambSetLabel = async (id, value) => {
    const sd = await _sndGetData();
    const scenes = (sd.ambiance?.scenes || []).map(s => s.id === id ? { ...s, label: value } : s);
    await _sndPatch({ ambiance: { scenes, volume: sd.ambiance?.volume ?? 0.5 } });
  };
  window._ambDelete = async (id) => {
    if (!confirm('Deze scène verwijderen?')) return;
    const sd = await _sndGetData();
    if (sd.ambiance?.actief === id) await _ambBroadcast(null);
    const scenes = (sd.ambiance?.scenes || []).filter(s => s.id !== id);
    await _sndPatch({ ambiance: { scenes, volume: sd.ambiance?.volume ?? 0.5 } });
    _renderGeluiden();
  };
  window._ambSetVolume = async (v) => {
    const sd = await _sndGetData();
    await _sndPatch({ ambiance: { scenes: sd.ambiance?.scenes || [], volume: parseFloat(v) } });
    if (sd.ambiance?.actief) await _ambBroadcast(sd.ambiance.actief); // live volume toepassen
  };

  // ── Diensten-sfeerloops (feature #2) ──
  // ── Kiezen uit de mediabibliotheek ────────────────────────────────────────
  // De picker levert een fileId; wat er daarna mee gebeurt verschilt per plek.
  // De naamsuggestie maakt de bibliotheek doorzoekbaar: "herberg-sfeerloop"
  // zegt over een jaar meer dan "snd_1790540871683".
  window._sndKiesStd = (key) => _sndKies(`geluid-${key}`, async (fileId) => {
    await _sndPatch({ standard: { [key]: fileId } });
    _renderGeluiden();
  });

  window._sndKiesCond = (key) => _sndKies(`conditie-${key}`, async (fileId) => {
    _sndOpenPid = '__cond__';
    await _sndPatch({ conditions: { [key]: fileId } });
    _renderGeluiden();
  });

  window._sndKiesMoment = (key) => _sndKies(`moment-${key}`, async (fileId) => {
    await _sndPatch({ momenten: { [key]: fileId } });
    _renderGeluiden();
  });

  window._sndKiesDienst = (key, label) => _sndKies(
    `${String(label || key).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-sfeerloop`,
    async (fileId) => {
      await _sndPatch({ serviceAmbiance: { [key]: fileId } });
      _renderGeluiden();
    });

  window._sndKiesBeurt = (pid) => _sndKies('beurtgeluid', async (fileId) => {
    _sndOpenPid = pid;
    await _sndPatch({ playerTurn: { [pid]: fileId } });
    _renderGeluiden();
  });

  window._sndKiesEmote = (pid, eid) => _sndKies('emote', async (fileId) => {
    _sndOpenPid = pid;
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    await _sndWriteEmotes(pid, library.map(e => e.id === eid ? { ...e, fileId } : e));
    _renderGeluiden();
  });

  // Een decor krijgt zijn naam uit de bibliotheek: daar staat hij al onder een
  // leesbare naam, en die twee horen niet uit elkaar te lopen.
  window._sndKiesDecor = () => _sndKies('sfeerloop', async (fileId) => {
    const sd  = await _sndGetData();
    const amb = sd.ambiance || { scenes: [], volume: 0.5 };
    let label = 'Nieuwe scène';
    try {
      const media = await api.listMedia();
      label = (media.files || []).find(f => f.id === fileId)?.naam || label;
    } catch { /* dan de standaardnaam */ }
    const scene = { id: `amb_${Date.now()}_${Math.random().toString(36).slice(2,6)}`, label, fileId };
    await _sndPatch({ ambiance: { scenes: [...(amb.scenes || []), scene], volume: amb.volume ?? 0.5 } });
    _renderGeluiden();
  });

  window._momentUpload = async (key, input) => {
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    await _sndPatch({ momenten: { [key]: fileId } });
    _renderGeluiden();
  };
  window._svcAmbUpload = async (key, input) => {
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    await _sndPatch({ serviceAmbiance: { [key]: fileId } });
    _renderGeluiden();
  };
  window._sndUploadStd = async (key, input) => {
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    await _sndPatch({ standard: { [key]: fileId } });
    _renderGeluiden();
  };

  window._sndUploadCond = async (key, input) => {
    _sndOpenPid = '__cond__';
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    await _sndPatch({ conditions: { [key]: fileId } });
    _renderGeluiden();
  };

  window._sndUploadPlayerTurn = async (pid, input) => {
    _sndOpenPid = pid;
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    await _sndPatch({ playerTurn: { [pid]: fileId } });
    _renderGeluiden();
  };

  window._sndRemovePlayerTurn = async (pid) => {
    _sndOpenPid = pid;
    await _sndPatch({ playerTurn: { [pid]: null } });
    _renderGeluiden();
  };

  // Schrijf de emote-set weg; alle 4 slots zijn actief, dus selected = alle library-id's
  // (zo blijft de spelerskaart/gevecht-code die 'selected' leest werken).
  const _sndWriteEmotes = (pid, library) =>
    _sndPatch({ emotes: { [pid]: { library, selected: library.map(e => e.id) } } });

  window._sndAddEmote = async (pid) => {
    _sndOpenPid = pid;   // blijf open na re-render
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    if (library.length >= 4) { _renderGeluiden(); return; }   // max 4 slots
    const newItem = { id: `em_${Date.now()}_${Math.random().toString(36).slice(2,6)}`, icon: '', label: '', fileId: null };
    await _sndWriteEmotes(pid, [...library, newItem]);
    _renderGeluiden();
  };

  window._sndDeleteEmote = async (pid, eid) => {
    _sndOpenPid = pid;
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    await _sndWriteEmotes(pid, library.filter(e => e.id !== eid));
    _renderGeluiden();
  };

  window._sndUpdateLabel = async (pid, eid, label) => {
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    await _sndWriteEmotes(pid, library.map(e => e.id === eid ? { ...e, label } : e));
  };

  window._sndUploadEmote = async (pid, eid, input) => {
    _sndOpenPid = pid;
    const file = input.files[0]; if (!file) return;
    const fileId = await _sndUploadFile(file); if (!fileId) return;
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    await _sndWriteEmotes(pid, library.map(e => e.id === eid ? { ...e, fileId } : e));
    _renderGeluiden();
  };

  window._sndClearFile = async (pid, eid) => {
    _sndOpenPid = pid;
    const sd = await _sndGetData();
    const { library } = _sndPlayerData(sd, pid);
    await _sndWriteEmotes(pid, library.map(e => e.id === eid ? { ...e, fileId: null } : e));
    _renderGeluiden();
  };
};

// DM panel Gevecht tab — setup fase
// ── Lootverdeler (DM) ────────────────────────────────────────────────────────
let _lootData = null;
let _lootLaatsteUitslag = null;

function _lootNaam(charId) {
  const c = (_combat?.combatants || []).find(x => x.entityId === charId);
  if (c) return c.name;
  const p = (_setupPersonages || []).find(e => e.id === charId);
  return p ? p.name : charId;
}

async function _lootOpen() {
  try {
    _lootData = await api.getLoot();
    if (!_lootData) _lootData = await api.lootStart(_combat?.encounterId || null);
  } catch (e) { alert('Fout: ' + e.message); return; }
  _lootLaatsteUitslag = null;
  window.app.openModal(_lootData?.encounterId ? 'Loot verdelen' : 'Loot verdelen', '', `<div id="loot-modal-body"></div>`);
  _renderLootModalBody();
}

function _rarPill(r) {
  if (!r) return '';
  return `<span class="loot-rar-pill" data-rarity="${esc(String(r).toLowerCase())}">${esc(r)}</span>`;
}

// Wat er met het goud gebeurt zodra de DM de verdeling afsluit. Wie meedeelt
// stond er al; wat ieder krijgt niet — en juist dat maakt een onverwachte naam
// zichtbaar. Het restje van een deling die niet opgaat valt bij één iemand
// (de server sorteert op id), dus dat zeggen we er ook bij: een centeling die
// nergens uit te leggen is, is erger dan een centeling die je ziet liggen.
function _muntKort(cl) {
  const n = window._muntNamen();
  const g = _clNaarGoud(cl);
  return [g.fl && `${g.fl} ${n.fl}`, g.kn && `${g.kn} ${n.kn}`, g.cl && `${g.cl} ${n.cl}`]
    .filter(Boolean).join(' · ') || `0 ${n.cl}`;
}

function _lootDeelRegel(lp) {
  const cl = _muntGoudCl({ goud: lp.goud || {} });
  if (!cl) return '';
  if (lp.gedeeldeBeurs) return 'het goud gaat naar de gedeelde beurs';
  const n = (lp.deelnemers || []).length;
  if (!n) return 'niemand deelt mee — het goud blijft liggen';
  const per  = Math.floor(cl / n);
  const rest = cl - per * n;
  const eerste = [...lp.deelnemers].sort()[0];
  return `ieder ${_muntKort(per)}`
    + (rest ? `, het restje van ${_muntKort(rest)} naar ${_lootNaam(eerste)}` : '');
}

function _renderLootModalBody() {
  const body = document.getElementById('loot-modal-body');
  if (!body) return;
  const lp = _lootData;
  if (!lp) { body.innerHTML = `<p class="dm-hint">Geen lootfase.</p>`; return; }
  const goud = lp.goud || { fl: 0, kn: 0, cl: 0 };
  const deelnemers = (lp.deelnemers || []).map(_lootNaam).join(', ') || '—';
  const deelRegel = _lootDeelRegel(lp);

  if (!lp.actief && !lp.items.some(i => i.status === 'toegewezen' || i.status === 'overgeslagen')) {
    // ── Pre-reveal: bewerkbaar ──
    body.innerHTML = `
      <div class="loot-modal">
        <div class="loot-goud-row">
          <span class="loot-lbl">${icon('coins')} Goud</span>
          <input class="dm-input dm-input-sm" style="width:90px" placeholder="1,34"
            value="${_muntGoudCl({ goud }) ? _clNaarTekst(_muntGoudCl({ goud })) : ''}"
            onchange="window.dmPanel.lootGoudChange(this.value)">
          <span class="dm-hint">${_muntUitleg(_muntGoudCl({ goud }), lp.relicten)}</span>
        </div>
        <div class="dm-section-label" style="margin-top:10px">Items <button class="dm-btn dm-btn-ghost dm-btn-sm" style="margin-left:8px" onclick="window.dmPanel.lootItemAdd()">${icon('plus')} Toevoegen</button></div>
        <div class="loot-items">
          ${lp.items.map(it => `
            <div class="loot-edit-row">
              ${it.bron ? `<span class="loot-bron" title="Komt uit deze vondst">${esc(it.bron)}</span>` : ''}
              <input class="dm-input dm-input-sm loot-edit-naam" value="${esc(it.naam)}" placeholder="Naam" onblur="window.dmPanel.lootItemField('${escArg(it.id)}','naam',this.value)">
              <input class="dm-input dm-input-sm" value="${esc(it.beschrijving || '')}" placeholder="Beschrijving" onblur="window.dmPanel.lootItemField('${escArg(it.id)}','beschrijving',this.value)">
              <select class="dm-select dm-select-sm" onchange="window.dmPanel.lootItemField('${escArg(it.id)}','rariteit',this.value)">
                ${['', 'common', 'uncommon', 'rare', 'very-rare', 'legendary'].map(r => `<option value="${r}" ${(String(it.rariteit || '').toLowerCase() === r) ? 'selected' : ''}>${r || '—'}</option>`).join('')}
              </select>
              <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.lootItemRemove('${escArg(it.id)}')">${icon('x')}</button>
            </div>`).join('') || `<p class="dm-hint">Nog geen items — voeg er toe of laat leeg voor alleen goud.</p>`}
        </div>
        <p class="dm-hint" style="margin-top:8px">Deelnemers: ${esc(deelnemers)}${deelRegel ? ` · ${esc(deelRegel)}` : ''}</p>
        <div class="dm-feature-row" style="margin-top:10px">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.lootCancel()">Annuleer</button>
          <button class="dm-btn dm-btn-primary" style="margin-left:auto" onclick="window.dmPanel.lootReveal()">Stuur naar spelers →</button>
        </div>
      </div>`;
    return;
  }

  if (lp.actief) {
    // ── Reveal-fase: live claims ──
    body.innerHTML = `
      <div class="loot-modal">
        <p class="dm-hint">Spelers claimen nu items. Goud (${goud.fl || 0} fl ${goud.kn || 0} kn ${goud.cl || 0} cl) wordt automatisch verdeeld.</p>
        <div class="loot-items">
          ${lp.items.filter(i => i.status === 'open').map(it => `
            <div class="loot-claim-row">
              <span class="loot-claim-naam">${_rarPill(it.rariteit)} ${esc(it.naam)}</span>
              <span class="loot-claim-count">${(it.claims || []).length} claim(s)</span>
              <span class="loot-claim-namen">${(it.claims || []).map(_lootNaam).map(esc).join(', ')}</span>
            </div>`).join('') || `<p class="dm-hint">Geen items om te claimen — alleen goud.</p>`}
        </div>
        <div class="dm-feature-row" style="margin-top:10px">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.lootCancel()">Annuleer</button>
          <button class="dm-btn dm-btn-danger" style="margin-left:auto" onclick="window.dmPanel.lootVerdeeld()">Verdeling afsluiten</button>
        </div>
      </div>`;
    return;
  }

  // ── Na verdeling: uitslag + overgeslagen items ──
  const u = _lootLaatsteUitslag;
  const overgeslagen = lp.items.filter(i => i.status === 'overgeslagen');
  body.innerHTML = `
    <div class="loot-modal">
      <div class="dm-section-label">Uitslag<span class="dm-sectie-hulp">${helpBtn('dm_loot_uitslag')}</span></div>
      ${(u?.items || lp.items.filter(i => i.status === 'toegewezen').map(i => ({ naam: i.naam, winnaar: i.winnaar, dobbelrol: i.dobbelrol }))).map(r => {
        const roll = r.dobbelrol && Object.keys(r.dobbelrol).length
          ? ' — ' + Object.entries(r.dobbelrol).map(([c, v]) => `${_lootNaam(c)}: ${v}`).join(', ')
          : '';
        return `<div class="loot-uitslag-row">${icon('sparkles')} <strong>${esc(_lootNaam(r.winnaar))}</strong> wint <strong>${esc(r.naam)}</strong>${esc(roll)}</div>`;
      }).join('') || `<p class="dm-hint">Geen items toegewezen.</p>`}
      ${u?.goud ? `<div class="loot-uitslag-row">${icon('coins')} Goud ${u.goud.gedeeld ? 'naar de groepskas' : 'verdeeld over de deelnemers'}.</div>` : ''}
      ${overgeslagen.length ? `
        <div class="dm-section-label" style="margin-top:10px">Niemand claimde</div>
        ${overgeslagen.map(it => `
          <div class="loot-edit-row">
            <span class="loot-claim-naam" style="flex:1">${_rarPill(it.rariteit)} ${esc(it.naam)}</span>
            <select class="dm-select dm-select-sm" id="loot-toewijs-${esc(it.id)}">
              <option value="">Toewijzen aan…</option>
              ${(lp.deelnemers || []).map(c => `<option value="${esc(c)}">${esc(_lootNaam(c))}</option>`).join('')}
            </select>
            <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.lootToewijzen('${escArg(it.id)}')">Geef</button>
          </div>`).join('')}` : ''}
      <div class="dm-feature-row" style="margin-top:10px">
        <button class="dm-btn dm-btn-primary" style="margin-left:auto" onclick="window.app.closeModal()">Klaar</button>
      </div>
    </div>`;
}

async function _lootSave() {
  if (!_lootData) return;
  try { _lootData = await api.lootUpdate({ goud: _lootData.goud, relicten: _lootData.relicten, items: _lootData.items }); }
  catch (e) { alert('Fout: ' + e.message); }
}
// Eén bedrag met een komma (1,34), net als in de vondst-editor; intern blijft
// het drie munten.
function _lootGoudChange(tekst) {
  if (!_lootData) return;
  _lootData.goud     = _clNaarGoud(_tekstNaarCl(tekst));
  // Ook hier de relikwieën bijwerken: past de DM het bedrag in de verdeling
  // met de hand aan, dan hoort de bijzin mee te veranderen.
  _lootData.relicten = _relictenUit(tekst);
  _lootSave().then(_renderLootModalBody);
}
function _lootItemAdd() { if (_lootData) { _lootData.items.push({ id: '', naam: '', beschrijving: '', rariteit: '', entityId: null, claimCount: 0, ikClaim: false, status: 'open' }); _lootSave().then(_renderLootModalBody); } }
function _lootItemRemove(id) { if (_lootData) { _lootData.items = _lootData.items.filter(i => i.id !== id); _lootSave().then(_renderLootModalBody); } }
function _lootItemField(id, veld, val) { if (_lootData) { const it = _lootData.items.find(i => i.id === id); if (it) { it[veld] = val; _lootSave(); } } }
async function _lootReveal() { try { _lootData = await api.lootReveal(); _renderLootModalBody(); } catch (e) { alert('Fout: ' + e.message); } }
async function _lootVerdeeld() {
  if (!confirm('Verdeling afsluiten? Items worden toegewezen (dobbelrol bij meerdere claims) en goud wordt bijgeschreven.')) return;
  try { const res = await api.lootVerdeeld(); _lootData = res.loot; _lootLaatsteUitslag = res.uitslag; _renderLootModalBody(); }
  catch (e) { alert('Fout: ' + e.message); }
}
async function _lootCancel() {
  if (!confirm('Lootfase annuleren? Niets wordt toegewezen.')) return;
  try { await api.lootCancel(); } catch (e) { /* ok */ }
  _lootData = null; window.app.closeModal();
}
async function _lootToewijzen(itemId) {
  const sel = document.getElementById('loot-toewijs-' + itemId);
  const characterId = sel?.value;
  if (!characterId) return;
  try { _lootData = await api.lootUpdate({ toewijzen: { itemId, characterId } }); _renderLootModalBody(); }
  catch (e) { alert('Fout: ' + e.message); }
}

// Wie staat aan welke kant? Het canvas kleurt spelers en tegenstanders al —
// per encounter in de tint van zijn thema — maar in de deelnemerslijst was dat
// alleen een stipje van acht pixels zonder tekst. Hier komen dezelfde twee
// kleuren terug, met een icoon en het woord erbij: een kleur alleen is geen
// informatie voor wie kleurenblind is, en "medestander" versus "summon" valt
// niet uit een tekening af te lezen.
const _KANT = {
  player: { label: 'speler',       icoon: 'user',      wij: true  },
  ally:   { label: 'medestander',  icoon: 'shield',    wij: true  },
  summon: { label: 'summon',       icoon: 'sparkles',  wij: true  },
  monster:{ label: 'tegenstander', icoon: 'skull',     wij: false },
};

// De kleuren van dít gevecht: die zijn bij het opstellen uit het canvas-thema
// van de encounter meegekomen. Staat er niets (een gevecht dat je met de hand
// opbouwde), dan het standaardthema.
function _kantKleuren(bron) {
  const kleur = bron?.canvasColors;
  const std = CANVAS_PRESETS[0];
  const rgb = (v, terugval) => `rgb(${(Array.isArray(v) ? v : terugval).join(',')})`;
  return { wij: rgb(kleur?.player, std.player), zij: rgb(kleur?.monster, std.monster) };
}

function _kantMerkHtml(type, kleuren) {
  const k = _KANT[type] || _KANT.monster;
  const kleur = k.wij ? kleuren.wij : kleuren.zij;
  return `<span class="dm-kant" style="--kant:${kleur}">
    <span class="dm-kant-balk"></span>
    <span class="dm-kant-icoon" title="${esc(k.label)}">${icon(k.icoon)}</span>
  </span>
  <span class="dm-kant-woord">${esc(k.label)}</span>`;
}

function _renderGevecht() {
  // Bij type *monster* met een gevulde bibliotheek doet één veld twee dingen:
  // een monster kiezen, of — als je niets uit de lijst pakt — gewoon een naam
  // typen. Dan hoeft er geen tweede naamveld te staan dat meestal leeg blijft.
  // Eén zoekveld voor drie dingen: een monster uit de bibliotheek, een kaartje
  // met een statblok, of gewoon een naam die je zelf tikt. Twee zoekvelden
  // onder elkaar (monsters én kaartjes) lazen als hetzelfde veld, twee keer.
  const _metStatblok = ['monster', 'ally', 'summon'].includes(_setupSelectedType);
  // Een kaartje dat al een afgeleide regel in de bibliotheek heeft, staat daar
  // al in — dan hoeft hij er niet een tweede keer onder een eigen kopje bij.
  const _zoekKaartjes = _metStatblok
    ? _setupPersonages
        .filter(e => e.stats && Object.values(e.stats).some(v => v !== null && v !== undefined && String(v).trim() !== ''))
        .filter(e => !_monsters.some(m => m.entityId === e.id))
        .sort((a, b) => {
          const gewenst = (_setupSelectedType === 'ally' || _setupSelectedType === 'summon') ? 'bondgenoot' : 'vijand';
          return ((b.data?.kant === gewenst) - (a.data?.kant === gewenst))
              || String(a.name).localeCompare(String(b.name), 'nl');
        })
    : [];
  const _zoekVeld = _metStatblok && (_monsters.length > 0 || _zoekKaartjes.length > 0);
  const _zoekWaarde = _setupSelectedPresetId
    ? (_monsters.find(m => m.id === _setupSelectedPresetId)?.name || '')
    : (_setupSelectedEntityId ? (_setupPersonages.find(e => e.id === _setupSelectedEntityId)?.name || '') : '');
  const el = document.getElementById('dm-gevecht-content');
  if (!el) return;

  if (!_combatLoaded) {
    el.innerHTML = _dmLoading();
    return;
  }

  if (_combat?.active) {
    const _won = _combat.winner === 'players';
    el.innerHTML = `
      <div class="dm-feature-section">
        <p class="dm-hint">${icon('swords')} Gevecht bezig — ronde ${_combat.round}. Het gevechtsscherm is voor iedereen zichtbaar.</p>
        <div class="dm-feature-row" style="margin-top:8px">
          ${_won ? `<button class="dm-btn dm-btn-primary" onclick="window.dmPanel.lootOpen()" title="Verdeel loot">${icon('coins')} Verdeel loot</button>` : ''}
          <button class="dm-btn dm-btn-danger" style="margin-left:auto" onclick="window.dmPanel.combatEnd()" title="Gevecht beëindigen">${icon('x')}</button>
        </div>
      </div>
    `;
    return;
  }

  const cs = _combat?.combatants || [];
  el.innerHTML = `
    <div class="dm-feature-section">
      <div class="dm-section-label">Deelnemers<span class="dm-sectie-hulp">${helpBtn('dm_loot_deelnemers')}</span></div>
      ${cs.length === 0 ? `<p class="dm-hint">Nog geen deelnemers toegevoegd.</p>` : `
        <div class="dm-setup-list">
          ${cs.map(c => `
            <div class="dm-setup-row">
              ${_kantMerkHtml(c.type, _kantKleuren(_combat))}
              <span class="dm-setup-name">${esc(c.name)}</span>
              <span class="dm-setup-meta">
                Initiative <input class="dm-setup-init-input" type="number" value="${c.initiative}" aria-label="Initiative van ${esc(c.name)}"
                  onchange="window.dmPanel.setupInitChange('${escArg(c.id)}', this.value)"
                  style="width:44px">
                · ${c.hp}/${c.maxHp} HP
              </span>
              <button class="dm-combatant-remove" onclick="window.dmPanel.combatRemove('${escArg(c.id)}')"
                title="${c.type === 'player'
                  ? 'Doet niet mee in dit gevecht — met de resetknop staat de party er weer'
                  : 'Uit dit gevecht halen'}">${icon('x')}</button>
            </div>
          `).join('')}
        </div>
      `}
      <!-- Bij een monster is het zoekveld óók het naamveld: kies je niets uit de
           lijst, dan is wat je typte de naam. Twee velden waarvan er één altijd
           leeg blijft is een vraag die je niet hoeft te stellen. -->
      <div class="dm-setup-form">
        <div class="dm-feature-row">
          <select id="dm-setup-type" class="dm-select dm-select-sm" aria-label="Soort deelnemer"
              onchange="window.dmPanel.setupTypeChange(this.value)">
            <option value="monster"   ${_setupSelectedType === 'monster'   ? 'selected' : ''}>Tegenstander</option>
            <option value="summon"    ${_setupSelectedType === 'summon'    ? 'selected' : ''}>Summon</option>
            <option value="ally"      ${_setupSelectedType === 'ally'      ? 'selected' : ''}>Medestander</option>
            <!-- Geen "Speler": de spelers van de actieve party staan er al in en
                 worden bijgehouden zolang het gevecht nog niet gestart is.
                 Iemand die er even niet bij hoort haal je uit de lijst; met de
                 resetknop staat de hele party er weer. -->
            <option value="companions">Huisdieren</option>
          </select>
        </div>
        ${_zoekVeld ? `
          <input id="dm-setup-monster-search" class="dm-input" list="dm-setup-monster-dl" autocomplete="off"
            placeholder="Zoek een monster of kaartje, of typ een eigen naam…"
            value="${esc(_zoekWaarde)}"
            onchange="window.dmPanel.setupZoek(this)"
            onkeydown="if(event.key==='Enter')window.dmPanel.setupAddSubmit()">
          <datalist id="dm-setup-monster-dl">
            ${_statblokOptiesHtml()}
            ${_zoekKaartjes.map(e => `<option value="${esc(e.name)}">kaartje${e.data?.kant ? ' · ' + esc(e.data.kant) : ''}${parseInt(e.stats?.hp) ? ' · HP ' + parseInt(e.stats.hp) : ''}</option>`).join('')}
          </datalist>
        ` : ''}
        ${_setupSelectedType === 'player' && _setupPersonages.some(e => e.subtype === 'speler' && (!window._activeGroupId || e.data?.groep === window._activeGroupId)) ? `
          <select id="dm-setup-entity" class="dm-select"
              onchange="window.dmPanel.setupEntityChange(this.value)">
            <option value="">— Handmatig invoeren —</option>
            ${_setupPersonages.filter(e => e.subtype === 'speler' && (!window._activeGroupId || e.data?.groep === window._activeGroupId)).map(e => `<option value="${esc(e.id)}" ${_setupSelectedEntityId === e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}
          </select>
        ` : ''}
        ${_zoekVeld ? '' : `
        <div class="dm-feature-row">
          <input id="dm-setup-name" class="dm-input" placeholder="Naam…"
            onkeydown="if(event.key==='Enter')window.dmPanel.setupAddSubmit()">
        </div>`}
        <div class="dm-feature-row">
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Initiative</span>
            <input id="dm-setup-init" class="dm-input dm-input-sm" type="number" value="10" style="width:52px">
          </label>
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Max HP</span>
            <input id="dm-setup-maxhp" class="dm-input dm-input-sm" type="number" value="10" style="width:52px">
          </label>
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">AC</span>
            <input id="dm-setup-ac" class="dm-input dm-input-sm" type="number" value="" placeholder="—" style="width:52px">
          </label>
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.setupAddSubmit()" title="Deze deelnemer toevoegen">${icon('plus')} Toevoegen</button>
        </div>
      </div>
      <!-- De twee knoppen die over het gevecht als geheel gaan, naast elkaar en
           met hun naam erbij: een gouden icoon zonder tekst laat je raden wat
           er gebeurt, en dit zijn nou net de twee die je niet per ongeluk wilt
           indrukken. -->
      <div class="dm-feature-row dm-knoprij" style="margin-top:8px;justify-content:flex-end">
        ${cs.length > 0 ? `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.setupReset()"
          title="Haalt iedereen uit het gevecht en zet de party er weer in, met hun huidige HP">${icon('refresh-cw')} Opnieuw beginnen</button>` : ''}
        <button class="dm-btn dm-btn-primary"
          onclick="window.dmPanel.combatStart()" ${cs.length === 0 ? 'disabled' : ''}
          title="Start het gevecht met deze deelnemers">${icon('swords')} Start gevecht</button>
      </div>
    </div>
  `;
};


// ── Loot-events ─────────────────────────────────────────────────────────────
// De bibliotheek van vondsten. De DC ernaast is een aantekening voor de DM —
// de spelers gooien aan tafel, en onthullen blijft een klik. Meerdere vondsten
// tegelijk aanvinken mag: die worden dan één verdeling, waarin elk item zijn
// eigen herkomst houdt.

let _lootEvents   = [];
let _lootSelectie = new Set();
let _lootConcept  = null;      // vondst in bewerking (werkkopie)
let _lootVoorwerpen = [];      // voor de koppeling aan een kaartje
let _lootDungeons   = [];      // voor de koppeling aan een kamer
let _lootEncounters = [];      // voor de mimic: welk gevecht springt eruit
let _lootTafels     = [];      // tafels waar een regel op kan gooien

const _LOOT_RARITEITEN = ['', 'Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary'];

const _leegItem = () => ({ naam: '', rariteit: '', entityId: null, beschrijving: '', willekeurig: false });

// Munten als één bedrag met een komma, zoals bij de Tweespalt: 1,34 is
// 1 gouden, 3 zilveren en 4 koperen munten — de tweede is een tiende van de
// eerste en de derde een honderdste, dus het leest als gewoon geld. Hoe ze
// heten bepaalt de campagne (window._muntNamen). Intern blijft alles in de
// kleinste munt; drie losse invoervakjes waren onnodig gepriegel.
const _clNaarTekst = (cl) => `${Math.floor(cl / 100)},${String(cl % 100).padStart(2, '0')}`;
// Naast een bedrag met komma mag je ook in munten schrijven: "2 pp", "3 ep",
// "5 gp 2 sp". Electrum (5 zilver) en platinum (10 goud) hebben geen eigen plek
// in de beurs — ze worden hier omgerekend, dus een vondst mág een platinum stuk
// bevatten en dat wordt gewoon 10 goud.
const _MUNT_CL_CLIENT = { fl: 100, gp: 100, kn: 10, sp: 10, cl: 1, cp: 1, ep: 50, pp: 1000 };

function _tekstNaarCl(tekst) {
  const t = String(tekst ?? '').trim();
  if (!t) return 0;
  if (/[a-z]/i.test(t)) {
    let totaal = 0;
    for (const m of t.matchAll(/(\d+(?:[.,]\d+)?)\s*(fl|kn|cl|gp|sp|cp|ep|pp)\b/gi)) {
      totaal += parseFloat(m[1].replace(',', '.')) * _MUNT_CL_CLIENT[m[2].toLowerCase()];
    }
    if (totaal) return Math.round(totaal);
  }
  const [heel, deel = ''] = t.replace('.', ',').split(',');
  const fl = parseInt(heel, 10) || 0;
  // "1,3" is 1 hele munt en 3 tienden — dus rechts aanvullen, niet links.
  const rest = parseInt((deel + '00').slice(0, 2), 10) || 0;
  return fl * 100 + rest;
}
// ── Relikwiemunten in een vondst ────────────────────────────────────────────
//
// Electrum en platinum hebben geen eigen plek in de beurs: ze worden bij het
// invoeren omgerekend (ep = 5 zilver, pp = 10 goud). Maar het zijn juist de
// munten die je víndt — oud geld in een grafkelder — en dan wil je ze bij naam
// noemen. Dus onthoudt een vondst welke relikwiemunten erin zaten; het bedrag
// blijft gewoon in centelingen staan, zodat claimen en verdelen er niets van
// hoeven te weten. Bij het claimen verdwijnen ze stilzwijgend in de beurs.
function _relictenUit(tekst) {
  const uit = {};
  for (const m of String(tekst ?? '').matchAll(/(\d+(?:[.,]\d+)?)\s*(ep|pp)\b/gi)) {
    const k = m[2].toLowerCase();
    uit[k] = (uit[k] || 0) + parseFloat(m[1].replace(',', '.'));
  }
  return Object.keys(uit).length ? uit : null;
}
// "3 Lion d'or · 1 Gouden Adelaer" — leeg als de DM ze geen naam gaf.
function _relictTekst(relicten) {
  if (!relicten) return '';
  const n = window._muntNamen();
  return Object.entries(relicten)
    .map(([k, aantal]) => (n[k] ? `${aantal} ${n[k]}` : ''))
    .filter(Boolean).join(' · ');
}

const _muntGoudCl = (c) => (c.goud?.fl || 0) * 100 + (c.goud?.kn || 0) * 10 + (c.goud?.cl || 0);
const _clNaarGoud = (cl) => ({ fl: Math.floor(cl / 100), kn: Math.floor((cl % 100) / 10), cl: cl % 10 });
function _muntUitleg(cl, relicten) {
  const n = window._muntNamen();
  if (!cl) return `bijv. 1,34 — ${n.fl.toLowerCase()}, ${n.kn.toLowerCase()}, ${n.cl.toLowerCase()} · of "2 pp", "3 ep"`;
  const g = _clNaarGoud(cl);
  const basis = [g.fl && `${g.fl} ${n.fl}`, g.kn && `${g.kn} ${n.kn}`, g.cl && `${g.cl} ${n.cl}`].filter(Boolean).join(' · ');
  const rel = _relictTekst(relicten);
  return rel ? `${basis}  —  waarvan ${rel}` : basis;
}

async function _renderLoot() {
  const el = _tabEl('loot');
  if (!el) return;
  el.innerHTML = _dmLoading('Vondsten laden…');
  try {
    const [d, vw, dungeons, encs, tafels] = await Promise.all([
      api.lootEvents(),
      api.listEntities('voorwerpen').catch(() => []),
      api.listDungeons().catch(() => []),
      api.listEncounters().catch(() => []),
      api.listTables().catch(() => []),
    ]);
    _lootEvents     = d.events || [];
    _lootVoorwerpen = vw || [];
    _lootDungeons   = dungeons || [];
    _lootEncounters = encs?.encounters || encs || [];
    _lootTafels     = tafels?.tables || tafels || [];
  } catch (e) {
    el.innerHTML = `<div class="dm-feature-section"><p class="dm-hint">Kon de vondsten niet laden: ${esc(e.message)}</p></div>`;
    return;
  }
  _renderLootInner();
}

function _lootPlek(ev) {
  if (!ev.roomId) return '';
  const d = (_lootDungeons || []).find(x => x.id === ev.dungeonId);
  const r = (d?.rooms || []).find(x => x.id === ev.roomId);
  return r ? `${d?.name || 'Dungeon'} · ${r.name || 'kamer'}` : '';
}
function _lootSamenvatting(ev) {
  const cl = _muntGoudCl(ev);
  const r  = ev.goudRandom || {};
  const rand = (r.vanCl || r.totCl) ? `${_clNaarTekst(r.vanCl || 0)}–${_clNaarTekst(r.totCl || 0)} gerold` : '';
  const items = (ev.items || []).length;
  return [_lootPlek(ev), items ? `${items} voorwerp${items === 1 ? '' : 'en'}` : '', cl ? _clNaarTekst(cl) : '', rand]
    .filter(Boolean).join(' · ') || 'leeg';
}

function _renderLootInner() {
  const el = _tabEl('loot');
  if (!el) return;
  // Een sjabloon is geen vondst die ergens ligt maar een mal: je maakt er een
  // kopie van, en die kopie leg je neer. Daarom staan ze apart, zonder vinkje
  // om te onthullen, met een knop "Gebruiken".
  const _rij = (ev, isSjabloon) => `
    <div class="dm-loot-rij${_lootSelectie.has(ev.id) ? ' dm-loot-rij--gekozen' : ''}" data-id="${esc(ev.id)}">
      ${isSjabloon ? '<span class="dm-loot-kies"></span>' : `
      <label class="dm-loot-kies" title="Aanvinken om te onthullen">
        <input type="checkbox" ${_lootSelectie.has(ev.id) ? 'checked' : ''}
          onchange="window.dmPanel.lootSelToggle('${escArg(ev.id)}')">
      </label>`}
      <div class="dm-loot-info">
        <span class="dm-loot-naam">${esc(ev.naam)}</span>
        <span class="dm-loot-meta">${esc(_lootSamenvatting(ev))}</span>
      </div>
      ${ev.dc ? `<span class="dm-loot-dc" title="${esc(ev.vaardigheid || 'Check')} — de spelers gooien aan tafel">DC ${ev.dc}${ev.vaardigheid ? ` ${esc(ev.vaardigheid)}` : ''}</span>` : ''}
      ${ev.mimicEncounterId ? `<span class="dm-loot-badge dm-loot-badge--mimic" title="Geen buit maar een gevecht">mimic</span>` : ''}
      ${ev.onthuld && !isSjabloon ? `<span class="dm-loot-badge dm-loot-badge--op">onthuld</span>` : ''}
      ${isSjabloon
        ? `<button class="dm-btn dm-btn-sm" onclick="window.dmPanel.lootEvKopie('${escArg(ev.id)}')" title="Maak hier een vondst van">${icon('plus')} Gebruiken</button>`
        : `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.lootEvKopie('${escArg(ev.id)}')" title="Kopie maken">${icon('plus')}</button>`}
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.lootEvBewerk('${escArg(ev.id)}')" title="Bewerken">${icon('pencil')}</button>
      <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window.dmPanel.lootEvVerwijder('${escArg(ev.id)}')" title="Verwijderen">${icon('trash')}</button>
    </div>`;

  const rijen     = _lootEvents.filter(e => !e.sjabloon).map(e => _rij(e, false)).join('');
  const sjablonen = _lootEvents.filter(e =>  e.sjabloon).map(e => _rij(e, true)).join('');

  const n = _lootSelectie.size;
  el.innerHTML = `
    ${_dmTabHead({ icon: 'vault', title: 'Loot', actions: helpBtn('dm_loot') })}
    <div class="dm-feature-section">
      <div class="dm-feature-row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
        <span class="dm-section-label" style="margin-bottom:0">Vondsten</span>
        <span class="dm-knoprij">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.lootEvNieuw()" title="Een lege vondst beginnen">${icon('plus')} Nieuwe vondst</button>
          ${_lootEvents.length ? `
          <input class="dm-input dm-input-sm" list="dm-loot-kopie-dl" style="width:190px"
            placeholder="…of kopieer een bestaande"
            title="Neemt naam, DC, goud en voorwerpen over; waar hij ligt niet"
            onchange="window.dmPanel.lootEvKopieVan(this)">
          <datalist id="dm-loot-kopie-dl">${_lootEvents.map(e => `<option value="${esc(e.naam || '')}">${esc(_lootSamenvatting(e))}</option>`).join('')}</datalist>` : ''}
          ${helpBtn('dm_loot_vondsten')}
        </span>
      </div>
      ${rijen || '<p class="dm-hint">Nog geen vondsten. Maak er een aan en koppel hem later aan een kamer.</p>'}
      <div class="dm-feature-row" style="margin-top:10px">
        <button id="dm-loot-onthul" class="dm-btn dm-btn-primary" ${n ? '' : 'disabled'}
          onclick="window.dmPanel.lootOnthulSelectie()" title="Maak een verdeling van de aangevinkte vondsten">
          ${icon('coins')} <span id="dm-loot-onthul-lbl">${_lootOnthulLabel()}</span></button>
        <span class="dm-hint" id="dm-loot-onthul-hint" style="margin-left:8px${n ? '' : ';display:none'}">Je stelt de verdeling daarna nog bij vóór de spelers hem zien.</span>
      </div>
      ${sjablonen ? `<div class="dm-section-label" style="margin-top:14px">Oude sjablonen<span class="dm-sectie-hulp">${helpBtn('dm_loot_sjablonen')}</span></div>
        <p class="dm-hint" style="margin:-2px 0 4px">Sjablonen zijn vervallen: een nieuwe vondst kopieer je voortaan van een bestaande. Deze staan er nog; "Gebruiken" maakt er een gewone vondst van, en daarna mogen ze weg.</p>
        ${sjablonen}` : ''}
    </div>
`;
}

// Het venster (her)tekenen. Staat het niet open, dan doet dit niets — zo mag
// elke handler hem blind aanroepen.
function _lootEditorVul() {
  const host = document.getElementById('dm-loot-editor');
  if (!host || !_lootConcept) return;
  host.innerHTML = _lootEditorHtml();
}

function _lootEditorOpen() {
  window.app.openModal(_lootConcept?.id ? 'Vondst bewerken' : 'Nieuwe vondst', 'buit',
    `<div id="dm-loot-editor"></div>`, 'dm_loot_editor');
  _lootEditorVul();
}

function _lootEditorHtml() {
  const c = _lootConcept;
  const dl = `<datalist id="dm-loot-vw-dl">${_lootVoorwerpen.map(v => `<option value="${esc(v.name)}">`).join('')}</datalist>`;
  // Een regel is óf een vast voorwerp (eventueel gekoppeld aan een kaartje), óf
  // een worp op een tafel. Die twee sluiten elkaar uit: staat er een tafel, dan
  // bepaalt de worp bij het onthullen wat het wordt.
  //
  // De oude "willekeurig"-knop — een loterij over alle kaartjes van een
  // zeldzaamheid — is eruit: in de bibliotheek staan kaartjes die nooit als
  // vondst horen op te duiken (het zwaard van de antagonist, een questvoorwerp),
  // en die trok hij vroeg of laat. Een tafel is een lijst die de DM zelf heeft
  // samengesteld. Bestaande regels met de oude vorm blijven werken; ze tonen
  // hier een regel die zegt wat er staat.
  const items = (c.items || []).map((it, i) => {
    const heeftTafel = !!it.tafelId;
    const gekoppeld  = !!it.entityId;
    return `
    <div class="dm-loot-item">
      <input class="dm-input dm-input-sm" style="flex:2;min-width:120px" placeholder="Naam voorwerp"
        value="${esc(it.naam || '')}" ${heeftTafel || it.willekeurig ? 'disabled' : ''}
        oninput="window.dmPanel.lootEvItemVeld(${i},'naam',this.value)">
      <input class="dm-input dm-input-sm" list="dm-loot-vw-dl" style="flex:1.5;min-width:110px"
        placeholder="Koppel aan kaartje…" value="${esc(_lootVoorwerpen.find(v => v.id === it.entityId)?.name || '')}"
        ${heeftTafel || it.willekeurig ? 'disabled' : ''}
        onchange="window.dmPanel.lootEvItemKoppel(${i}, this.value, this)">
      <input class="dm-input dm-input-sm" list="dm-loot-tafel-dl" style="flex:1.5;min-width:110px"
        placeholder="…of gooi op een tafel" value="${esc((_lootTafels.find(t => t.id === it.tafelId) || {}).name || '')}"
        ${gekoppeld ? 'disabled' : ''}
        title="${gekoppeld ? 'Er hangt al een kaartje aan deze regel' : 'De worp bepaalt bij het onthullen welk voorwerp het wordt'}"
        onchange="window.dmPanel.lootEvItemTafel(${i}, this.value, this)">
      ${it.willekeurig ? `<span class="dm-hint" title="Oude vorm: loten op zeldzaamheid">loterij (${esc(it.rariteit || 'elke rarity')})</span>` : ''}
      <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger" onclick="window.dmPanel.lootEvItemDel(${i})" title="Regel verwijderen">${icon('x')}</button>
    </div>`;
  }).join('');
  const tafelDl = `<datalist id="dm-loot-tafel-dl">${_lootTafels.map(t => `<option value="${esc(t.name)}">${esc(t.type === 'weighted' ? 'gewogen tafel' : 'tafel')}</option>`).join('')}</datalist>`;

  const r = c.goudRandom || { van: 0, tot: 0, munt: 'fl' };
  return `${dl}${tafelDl}
    <div class="dm-feature-section">
      <div class="dm-section-label">${c.id ? 'Vondst bewerken' : 'Nieuwe vondst'}<span class="dm-sectie-hulp">${helpBtn('dm_loot_editor')}</span></div>
      <div class="dm-form-row">
        <label class="dm-form-label">Naam</label>
        <input class="dm-input" value="${esc(c.naam || '')}" placeholder="Geldzak in de haard"
          oninput="window.dmPanel.lootEvVeld('naam', this.value)">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Check</label>
        <input class="dm-input dm-input-sm" type="number" style="width:70px" placeholder="DC" value="${c.dc || ''}"
          oninput="window.dmPanel.lootEvVeld('dc', this.value)">
        <input class="dm-input dm-input-sm" style="flex:1;min-width:120px" placeholder="Investigation, Perception…"
          value="${esc(c.vaardigheid || '')}" oninput="window.dmPanel.lootEvVeld('vaardigheid', this.value)">
      </div>
      <div class="dm-form-row">
        <label class="dm-loot-check" title="Geen buit maar een gevecht: de kist blijkt een wezen">
          <input type="checkbox" ${c.mimicEncounterId || c.mimic ? 'checked' : ''}
            onchange="window.dmPanel.lootEvMimic(this.checked)"> Dit is een mimic
        </label>
        <span class="dm-hint">${c.mimicEncounterId ? 'Het mimic-gevecht staat klaar.' : 'De app zet het gevecht klaar zodra je dit aanvinkt.'}</span>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Dungeon</label>
        <select class="dm-input dm-input-sm" style="flex:1;min-width:130px"
          onchange="window.dmPanel.lootEvDungeon(this.value)">
          <option value="">— los, niet in een dungeon —</option>
          ${(_lootDungeons || []).map(d => `<option value="${esc(d.id)}" ${c.dungeonId === d.id ? 'selected' : ''}>${esc(d.name || 'Dungeon')}</option>`).join('')}
        </select>
        ${c.dungeonId ? `
        <select class="dm-input dm-input-sm" style="flex:1;min-width:130px"
          onchange="window.dmPanel.lootEvVeld('roomId', this.value)">
          <option value="">— kamer kiezen —</option>
          ${((_lootDungeons || []).find(d => d.id === c.dungeonId)?.rooms || []).map(r => `<option value="${esc(r.id)}" ${c.roomId === r.id ? 'selected' : ''}>${esc(r.name || 'Kamer')}</option>`).join('')}
        </select>` : ''}
      </div>
      <div class="dm-section-label" style="margin-top:10px">${icon('coins')} Goud<span class="dm-sectie-hulp">${helpBtn('dm_loot_goud')}</span></div>
      <!-- Twee velden naast elkaar, links uitgelijnd. Het gerolde bereik is
           één veld ("2-5" of "2,34-8,1"): van en tot apart vroeg twee
           handelingen voor één gedachte, en zette de hele rij in een kolom. -->
      <div class="dm-feature-row dm-sb-rij">
        <!-- Een vast bedrag en een worp sluiten elkaar uit: staat er allebei
             iets, dan is niet te zeggen wat er in de kist ligt. Het invullen
             van de een maakt de ander dus leeg, en je ziet dat gebeuren. -->
        <div class="dm-form-row">
          <label class="dm-form-label">Vast bedrag</label>
          <input class="dm-input dm-input-sm" style="width:110px" placeholder="1,34"
            ${_lootBereikTekst(r) ? 'disabled title="Er staat een worp; maak die leeg om een vast bedrag te zetten"' : ''}
            value="${_muntGoudCl(c) ? _clNaarTekst(_muntGoudCl(c)) : ''}"
            onchange="window.dmPanel.lootEvGoud(this.value, true)">
        </div>
        <div class="dm-form-row">
          <label class="dm-form-label">Of gerold</label>
          <input class="dm-input dm-input-sm" style="width:150px" placeholder="2-5 of 2,34-8,10"
            ${_muntGoudCl(c) ? 'disabled title="Er staat een vast bedrag; maak dat leeg om te laten rollen"' : ''}
            value="${_lootBereikTekst(r)}"
            title="Een bereik; het bedrag wordt pas bij het onthullen gegooid"
            onchange="window.dmPanel.lootEvBereik(this.value, this)">
        </div>
      </div>
      <div class="dm-section-label" style="margin-top:10px">Voorwerpen
        <button class="dm-btn dm-btn-ghost dm-btn-sm" style="margin-left:8px" onclick="window.dmPanel.lootEvItemAdd()">${icon('plus')} Voeg voorwerp toe</button>
      </div>
      ${items || '<p class="dm-hint">Nog geen voorwerpen in deze vondst.</p>'}
      <div class="dm-form-row">
        <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.lootEvOpslaan()" title="Opslaan">${icon('save')} Opslaan</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.dmPanel.lootEvAnnuleer()" title="Annuleren">${icon('x')}</button>
      </div>
    </div>`;
}

// Een nieuwe vondst, eventueel als kopie van een bestaande. Dat vervangt de
// sjablonen: die waren een tweede sóórt vondst die nergens lag en niet onthuld
// kon worden, terwijl je in de praktijk gewoon "zoiets als die vorige kist"
// wilde. Kopiëren doet dat, zonder extra begrip.
function _lootEvNieuw(bronId) {
  const bron = bronId ? _lootEvents.find(e => e.id === bronId) : null;
  if (bron) {
    _lootConcept = JSON.parse(JSON.stringify(bron));
    _lootConcept.id = null;                       // het is een nieuwe vondst
    _lootConcept.naam = `${bron.naam || 'Vondst'} (kopie)`;
    _lootConcept.onthuld = false;
    _lootConcept.dungeonId = null;                // hij ligt nog nergens
    _lootConcept.roomId = null;
  } else {
    _lootConcept = { naam: '', dc: 0, vaardigheid: '', goud: { fl: 0, kn: 0, cl: 0 },
                     goudRandom: { vanCl: 0, totCl: 0 }, items: [] };
  }
  if (!_lootConcept.goudRandom) _lootConcept.goudRandom = { vanCl: 0, totCl: 0 };
  _lootEditorOpen();
}
function _lootEvBewerk(id) {
  const ev = _lootEvents.find(e => e.id === id);
  if (!ev) return;
  // Werkkopie: pas bij Opslaan gaat het naar de server.
  _lootConcept = JSON.parse(JSON.stringify(ev));
  if (!_lootConcept.goudRandom) _lootConcept.goudRandom = { vanCl: 0, totCl: 0 };
  _lootEditorOpen();
}
function _lootEvAnnuleer() { _lootConcept = null; window.app.closeModal?.(); _renderLootInner(); }
function _lootEvVeld(veld, waarde) {
  if (!_lootConcept) return;
  _lootConcept[veld] = veld === 'dc' ? (parseInt(waarde) || 0) : waarde;
}
// Van dungeon wisselen maakt de kamerkeuze ongeldig; die hoort dan leeg.
function _lootEvDungeon(id) {
  if (!_lootConcept) return;
  _lootConcept.dungeonId = id || null;
  _lootConcept.roomId = null;
  _lootEditorVul();
}
function _lootEvGoud(tekst, hertekenen) {
  if (!_lootConcept) return;
  _lootConcept.goud     = _clNaarGoud(_tekstNaarCl(tekst));
  _lootConcept.relicten = _relictenUit(tekst);
  // Een vast bedrag en een worp sluiten elkaar uit.
  if (_muntGoudCl(_lootConcept)) _lootConcept.goudRandom = { vanCl: 0, totCl: 0 };
  const hint = document.getElementById('dm-loot-munt-uitleg');
  if (hint) hint.textContent = _muntUitleg(_muntGoudCl(_lootConcept), _lootConcept.relicten);
  if (hertekenen) _lootEditorVul();
}
// Het bereik als tekst: "2-5", of met komma's "2,34-8,10". Leeg als er niets
// staat — dan is er geen worp en telt alleen het vaste bedrag.
function _lootBereikTekst(r) {
  if (!r || (!r.vanCl && !r.totCl)) return '';
  return `${_clNaarTekst(r.vanCl || 0)}-${_clNaarTekst(r.totCl || 0)}`;
}

// Eén veld voor het hele bereik. Het scheidingsteken is het streepje; de komma
// hoort bij het bedrag zelf (1,34 = 1 florinde, 3 knakers, 4 centelingen), dus
// die twee bijten elkaar niet. Onleesbare invoer flitst rood en verandert niets
// — stil negeren zou betekenen dat je denkt dat je iets hebt ingesteld.
function _lootEvBereik(tekst, veld) {
  if (!_lootConcept) return;
  const rauw = String(tekst || '').trim();
  if (!rauw) { _lootConcept.goudRandom = { vanCl: 0, totCl: 0 }; return; }
  const delen = rauw.split(/\s*[-–—]\s*/);
  const vanCl = _tekstNaarCl(delen[0]);
  const totCl = delen.length > 1 ? _tekstNaarCl(delen[1]) : 0;
  if (delen.length < 2 || (!vanCl && !totCl)) {
    veld?.classList.add('dm-input--err');
    setTimeout(() => veld?.classList.remove('dm-input--err'), 1200);
    return;
  }
  // Andersom ingetikt is geen fout, gewoon andersom bedoeld.
  _lootConcept.goudRandom = { vanCl: Math.min(vanCl, totCl), totCl: Math.max(vanCl, totCl) };
  _lootConcept.goud = { fl: 0, kn: 0, cl: 0 };   // de worp vervangt het vaste bedrag
  _lootConcept.relicten = null;
  _lootEditorVul();
}

function _lootEvRandom(veld, waarde) {
  if (!_lootConcept) return;
  if (!_lootConcept.goudRandom) _lootConcept.goudRandom = { vanCl: 0, totCl: 0 };
  _lootConcept.goudRandom[veld] = _tekstNaarCl(waarde);
}
function _lootEvItemAdd() { if (!_lootConcept) return; (_lootConcept.items ||= []).push(_leegItem()); _lootEditorVul(); }
function _lootEvItemDel(i) { if (!_lootConcept) return; _lootConcept.items.splice(i, 1); _lootEditorVul(); }
function _lootEvItemVeld(i, veld, waarde) {
  const it = _lootConcept?.items?.[i];
  if (!it) return;
  it[veld] = waarde;
  if (veld === 'willekeurig') _lootEditorVul();   // velden aan/uit zetten
}
// Naam → id, met een korte foutflits als er geen kaartje met die naam bestaat.
// Een regel op een tafel laten gooien. Kiezen sluit het kaartje uit: twee
// bronnen voor één voorwerp zou betekenen dat de worp het kaartje overschrijft,
// en dan is niet meer te zien wat er in de kist lag.
function _lootEvItemTafel(i, naam, invoer) {
  const it = _lootConcept?.items?.[i];
  if (!it) return;
  const gezocht = String(naam || '').trim().toLowerCase();
  if (!gezocht) { it.tafelId = null; _lootEditorVul(); return; }
  const t = _lootTafels.find(x => String(x.name || '').toLowerCase() === gezocht);
  if (!t) {
    invoer?.classList.add('dm-input--err');
    setTimeout(() => invoer?.classList.remove('dm-input--err'), 1200);
    return;
  }
  it.tafelId = t.id;
  it.entityId = null;
  it.willekeurig = false;
  if (!it.naam) it.naam = `Worp op ${t.name}`;
  _lootEditorVul();
}

// Het mimic-vinkje. Welk gevecht erbij hoort weet de server; die maakt het
// zo nodig aan met het Mimic-statblok uit de SRD.
function _lootEvMimic(aan) {
  if (!_lootConcept) return;
  _lootConcept.mimic = !!aan;
  if (!aan) _lootConcept.mimicEncounterId = null;
  _lootEditorVul();
}

function _lootEvItemKoppel(i, naam, invoer) {
  const it = _lootConcept?.items?.[i];
  if (!it) return;
  const gezocht = String(naam || '').trim().toLowerCase();
  if (!gezocht) { it.entityId = null; return; }
  const v = _lootVoorwerpen.find(x => x.name.toLowerCase() === gezocht);
  if (!v) {
    invoer?.classList.add('dm-input--err');
    setTimeout(() => invoer?.classList.remove('dm-input--err'), 1200);
    return;
  }
  it.entityId  = v.id;
  it.tafelId   = null;                 // een kaartje en een worp sluiten elkaar uit
  if (!it.naam) it.naam = v.name;
  if (!it.rariteit && v.data?.rariteit) it.rariteit = v.data.rariteit;
  _lootEditorVul();
}
async function _lootEvOpslaan() {
  if (!_lootConcept) return;
  const c = _lootConcept;
  if (!String(c.naam || '').trim()) { alert('Geef de vondst een naam.'); return; }
  try {
    if (c.id) await api.lootEventUpdate(c.id, c);
    else      await api.lootEventCreate(c);
    _lootConcept = null;
    window.app.closeModal?.();
    await _renderLoot();
  } catch (e) { alert('Opslaan mislukt: ' + e.message); }
}
async function _lootEvVerwijder(id) {
  const ev = _lootEvents.find(e => e.id === id);
  if (!confirm(`"${ev?.naam || 'Deze vondst'}" verwijderen?`)) return;
  try { await api.lootEventDelete(id); _lootSelectie.delete(id); await _renderLoot(); }
  catch (e) { alert('Verwijderen mislukt: ' + e.message); }
}
async function _lootEvKopie(id) {
  try { await api.lootEventKopie(id); await _renderLoot(); }
  catch (e) { alert('Kopiëren mislukt: ' + e.message); }
}
const _lootOnthulLabel = () => {
  const n = _lootSelectie.size;
  return n ? `Onthul ${n} vondst${n === 1 ? '' : 'en'}` : 'Onthul selectie';
};
// Bewust géén hertekening van de hele lijst: dan verdwijnt het vakje onder je
// muis terwijl je er nog een tweede wilt aanvinken. Alleen de regel en de knop
// bijwerken.
function _lootSelToggle(id) {
  _lootSelectie.has(id) ? _lootSelectie.delete(id) : _lootSelectie.add(id);
  document.querySelector(`.dm-loot-rij[data-id="${id}"]`)
    ?.classList.toggle('dm-loot-rij--gekozen', _lootSelectie.has(id));
  const knop = document.getElementById('dm-loot-onthul');
  const lbl  = document.getElementById('dm-loot-onthul-lbl');
  const hint = document.getElementById('dm-loot-onthul-hint');
  if (knop) knop.disabled = _lootSelectie.size === 0;
  if (lbl)  lbl.textContent = _lootOnthulLabel();
  if (hint) hint.style.display = _lootSelectie.size ? '' : 'none';
}
// Bouwt de verdeling en opent de bestaande lootmodal: daar stelt de DM 'm
// eventueel nog bij en drukt hij op onthullen. Zo blijft er één plek waar
// claimen, afrollen en uitdelen gebeurt.
// Bouwt de verdeling en opent het lootvenster. Ook aangeroepen vanuit de
// dungeonkaart, zodat er één plek is waar loot daadwerkelijk wordt uitgedeeld.
async function _lootVerdelingOpenen(ids) {
  const res = await api.lootVerdeling(ids);
  // Een mimic levert geen verdeling op maar een gevecht. Het tafelscherm heeft
  // de ontknoping al; de DM bepaalt zelf wanneer het gevecht begint.
  if (res?.mimic) {
    const naam = res.mimic.encounterNaam || 'het gevecht';
    if (confirm(`"${res.mimic.naam}" is een mimic! ${naam} nu starten?`)) await _encStart(res.mimic.encounterId);
    return;
  }
  _lootData = res;
  _lootLaatsteUitslag = null;
  window.app.openModal('Loot verdelen', '', `<div id="loot-modal-body"></div>`);
  _renderLootModalBody();
}
async function _lootOnthulSelectie() {
  if (!_lootSelectie.size) return;
  try {
    await _lootVerdelingOpenen([..._lootSelectie]);
    _lootSelectie.clear();
    _renderLoot();
  } catch (e) { alert('Kon de verdeling niet maken: ' + e.message); }
}

// ── Rust (eigen tab) — party-brede Long/Short Rest + sfeerconfig ─────────────
async function _renderRust() {
  const el = _tabEl('rust');
  if (!el) return;
  el.innerHTML = _dmLoading('Laden…');
  const rustCfg = window.app?.state?.meta?.rust || {};
  let tables = [];
  // api.listTables() geeft een kále array terug (net als in de Tafels-tab), niet { tables: [...] };
  // de oude `?.tables` liet de dropdown daarom altijd leeg → koppeling leek weg (en Opslaan wiste 'm).
  // Alle tafels waar je een regel uit kunt trekken. Alleen de namengenerator
  // valt af — een voor- en achternaam is geen nachtelijk voorval. Eerder stond
  // hier `type === 'weighted'`, waardoor de helft van je tafels onzichtbaar was
  // zonder dat ergens stond waarom; de server rolt nu ook een gewone lijst.
  try { tables = ((await api.listTables()) || []).filter(t => t.type !== 'combined'); } catch { tables = []; }
  _rustPendingVeldBg = null;
  _rustPendingKorteBg = null;
  const herbergNaam = window.app?.state?.meta?.herberg?.naam || 'De herberg';
  const loc = window._dmRustLocatie || 'veld';

  el.innerHTML = `
    ${_dmTabHead({ icon: 'moon', title: 'Rust', actions: helpBtn('dm_rust') })}

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('moon')} Rust starten<span class="dm-sectie-hulp">${helpBtn('dm_rust_starten')}</span></div>
      <div class="dm-hint" style="margin:-2px 0 5px">Waar rust de party?</div>
      <div class="dm-rust-locatie" role="group" aria-label="Rustlocatie" style="display:flex;gap:6px;margin-bottom:8px">
        <button class="dm-btn dm-btn-ghost dm-btn-sm dm-rust-loc-btn${loc==='veld'?' is-actief':''}" data-loc="veld"
          onclick="window._dmRustKiesLoc('veld')">${icon('tree-pine')} In het veld</button>
        <button class="dm-btn dm-btn-ghost dm-btn-sm dm-rust-loc-btn${loc==='herberg'?' is-actief':''}" data-loc="herberg"
          title="${esc(herbergNaam)}"
          onclick="window._dmRustKiesLoc('herberg')">${icon('beer')} In de herberg</button>
      </div>
      <div class="dm-hint" style="margin:0 0 5px">Wat voor rust?</div>
      <div class="dm-feature-row" style="gap:8px;align-items:center;flex-wrap:wrap">
        <button class="dm-btn dm-btn-primary" onclick="window._dmRust('long')" title="Long Rest — party-breed">${icon('moon')} Long Rest</button>
        <button class="dm-btn dm-btn-ghost" onclick="window._dmRust('short')" title="Short Rest — party-breed">${icon('zap')} Short Rest</button>
        <span id="dm-rust-status" style="font-size:11px;color:#6a9050"></span>
      </div>
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('moon')} Sfeer & gebeurtenissen<span class="dm-sectie-hulp">${helpBtn('dm_rust_sfeer')}</span></div>

      <div class="dm-form-row" style="flex-direction:column;gap:6px">
        <label class="dm-form-label">Achtergrond — Long Rest buiten (veld)</label>
        <div class="dm-feature-row">
          <label class="dm-btn dm-btn-ghost dm-btn-sm" style="cursor:pointer">${icon('camera')} ${rustCfg.veldBackdropId ? 'Vervang' : 'Kies afbeelding'}
            <input type="file" accept="image/*" class="hidden" onchange="window._rustUploadBg('veld', this.files[0])">
          </label>
          <span id="rust-veld-status" class="dm-hint" style="display:inline-flex;align-items:center;gap:3px${rustCfg.veldBackdropId ? ';color:#6a9050' : ''}">${rustCfg.veldBackdropId ? icon('check') + ' Ingesteld' : 'Nog geen afbeelding'}</span>
        </div>
      </div>

      <div class="dm-form-row" style="flex-direction:column;gap:6px">
        <label class="dm-form-label">Achtergrond — Short Rest</label>
        <div class="dm-feature-row">
          <label class="dm-btn dm-btn-ghost dm-btn-sm" style="cursor:pointer">${icon('camera')} ${rustCfg.korteRustBackdropId ? 'Vervang' : 'Kies afbeelding'}
            <input type="file" accept="image/*" class="hidden" onchange="window._rustUploadBg('korte', this.files[0])">
          </label>
          <span id="rust-korte-status" class="dm-hint" style="display:inline-flex;align-items:center;gap:3px${rustCfg.korteRustBackdropId ? ';color:#6a9050' : ''}">${rustCfg.korteRustBackdropId ? icon('check') + ' Ingesteld' : 'Nog geen afbeelding'}</span>
        </div>
      </div>

      <div class="dm-form-row">
        <label class="dm-form-label">Gebeurtenissen-tabel — Long Rest buiten</label>
        <select id="rust-event-veld" class="dm-select">
          <option value="">— Geen —</option>
          ${tables.map(t => `<option value="${esc(t.id)}" ${(rustCfg.veldEventTableId || rustCfg.eventTableId) === t.id ? 'selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
        </select>
      </div>

      <div class="dm-form-row">
        <label class="dm-form-label">Gebeurtenissen-tabel — Long Rest herberg</label>
        <select id="rust-event-herberg" class="dm-select">
          <option value="">— Geen —</option>
          ${tables.map(t => `<option value="${esc(t.id)}" ${rustCfg.herbergEventTableId === t.id ? 'selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
        </select>
      </div>

      ${_bewaarMerk('rust')}
    </div>

    <!-- Level omhoog stond hier, met als enige argument dat het aan het eind
         van een sessie gebeurt. Maar rust is iets wat de party dóét en een
         level is iets wat jij gúnt; dat zijn twee handelingen. Het staat nu bij
         Verzoeken → Gunnen, naast inspiratie en uitputting: alles wat van jou
         naar een speler gaat, op één plek. -->
    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('hand')} Gunnen</div>
      <p class="dm-hint" style="margin:0 0 8px">Een level omhoog, inspiratie en uitputting staan bij <strong>Verzoeken</strong> — daar geef je ze per speler.</p>
      <div class="dm-feature-row" style="gap:8px;align-items:center;flex-wrap:wrap">
        <button class="dm-btn dm-btn-ghost" onclick="window.dmPanel.switchTab('verzoeken')"
          title="Naar Verzoeken → Gunnen">${icon('hand')} Naar Gunnen</button>
        <button class="dm-btn dm-btn-primary dm-btn-sm" onclick="window._dmLevelUpGun(1)"
          title="Iedere aanwezige speler krijgt een level-up klaargezet">${icon('star')} Hele party een level</button>
        <span id="dm-levelup-status" style="font-size:11px;color:#6a9050"></span>
      </div>
      <div id="dm-levelup-lijst" class="dm-hint" style="font-size:11px;margin-top:6px"></div>
    </div>`;
};

// ── Gedeelde rust-helpers (Rust-tab én regie-balk gebruiken deze) ──
window._dmRustLocatie = window._dmRustLocatie || 'veld';
window._dmRustKiesLoc = function(l) {
  window._dmRustLocatie = l;
  document.querySelectorAll('.dm-rust-loc-btn').forEach(b => b.classList.toggle('is-actief', b.dataset.loc === l));
};
// ── Wat verdwijnt er? ──────────────────────────────────────────────────────
// **De app rekent voor, jij tekent af.** Drie momenten leveren dezelfde lijst
// (einde gevecht, korte rust, lange rust) en ze stellen allemaal dezelfde
// vraag, dus is er één venster. Per regel staat de reden erbij, en wat de app
// **zeker** weet staat voorgevinkt: de rondes zijn om, of de duur is korter dan
// de rust. Wat hij niet kan weten staat uit — Goodberry houdt 24 uur en hoeveel
// tijd er omging weet alleen de tafel.
//
// Eerder ruimde de app dit stil op. Dat is precies wat hier niet meer gebeurt:
// er verdwijnt pas iets als je op de knop drukt.
const _VERVAL_KOP = {
  'gevecht':   'Het gevecht is uit',
  'rust-kort': 'Na de korte rust',
  'rust-lang': 'Na de lange rust',
};

window._vervalVraag = function(lijst, wanneer) {
  const regels = (lijst || []).filter(r => r && r.id);
  if (!regels.length) return;           // niets te vragen, dus geen venster
  const rij = (r, i) => `
    <label class="dm-verval-rij">
      <input type="checkbox" data-verval="${i}"${r.zeker ? ' checked' : ''}>
      <span class="dm-verval-naam">${esc(r.naam)}</span>
      <span class="dm-verval-speler">${esc(r.speler || '')}</span>
      <span class="dm-verval-reden${r.zeker ? ' is-zeker' : ''}">${esc(r.reden || '')}</span>
    </label>`;
  window.app.openModal(_VERVAL_KOP[wanneer] || 'Wat verdwijnt er?', '', `
    <div class="dm-feature-section" style="margin:0">
      <p class="dm-hint">Aangevinkt verdwijnt. Wat de app zeker weet staat voor;
        de rest is een vraag — buiten een gevecht heeft hij geen klok.</p>
      <div class="dm-verval-lijst">${regels.map(rij).join('')}</div>
      <div class="dm-feature-row" style="justify-content:flex-end">
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Laat alles staan</button>
        <button class="dm-btn dm-btn-primary" onclick="window._vervalDoorvoeren()">Doen</button>
      </div>
    </div>`);
  window._vervalRegels = regels;
};

window._vervalDoorvoeren = async function() {
  const regels = window._vervalRegels || [];
  const gekozen = [...document.querySelectorAll('#m-body [data-verval]')]
    .filter(el => el.checked)
    .map(el => regels[Number(el.dataset.verval)])
    .filter(Boolean);
  window.app.closeModal();
  window._vervalRegels = null;
  if (!gekozen.length) return;
  try {
    const r = await api.post('/oproep/verval', { regels: gekozen });
    const n = (r.weg || []).length;
    if (n) window._showToast?.(`${window.icon('hourglass')} ${n} ${n === 1 ? 'ding' : 'dingen'} verdwenen`);
  } catch (e) { alert('Fout: ' + (e.message || '?')); }
};

window._dmRust = async function(type, locatie) {
  const statusEl = document.getElementById('dm-rust-status');
  locatie = locatie || window._dmRustLocatie || 'veld';
  if (statusEl) statusEl.textContent = '…';
  try {
    if (type === 'short') {
      const r = await api.partyShortRest({ locatie });
      if (statusEl) statusEl.textContent = `✓ Short Rest uitgevoerd voor ${r.spelers} speler(s)`;
      window._vervalVraag(r.vervalt, 'rust-kort');
    } else {
      const r = await api.partyLongRest({ locatie });
      let msg = `✓ Long Rest (${r.resetCount} charges herladen`;
      if (r.kosten) msg += `, ${r.kosten.totaal.fl} fl. ${r.kosten.totaal.kn} kn. afgeschreven`;
      if (r.roddelsOnthuld) msg += `, ${r.roddelsOnthuld} roddels onthuld`;
      msg += ')';
      if (statusEl) statusEl.textContent = msg;
      window._vervalVraag(r.vervalt, 'rust-lang');
    }
    if (statusEl) setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 8000);
  } catch(err) {
    if (statusEl) statusEl.textContent = 'Fout: ' + (err.message || '?');
  }
};

// Gunnen, niet uitvoeren: de speler verzilvert zelf. `aantal: 0` trekt alles in.
window._dmLevelUpGun = async function(aantal) {
  const statusEl = document.getElementById('dm-levelup-status');
  if (statusEl) statusEl.textContent = '…';
  try {
    const r = await api.post('/party/level-up-tegoed', { aantal });
    const n = Object.keys(r.tegoed || {}).length;
    if (statusEl) statusEl.textContent = aantal === 0
      ? '✓ Ingetrokken'
      : `✓ Klaargezet voor ${r.spelers?.length || 0} speler(s)`;
    const lijst = document.getElementById('dm-levelup-lijst');
    if (lijst) lijst.textContent = n ? `${n} speler(s) hebben nog een level-up openstaan.` : '';
    if (statusEl) setTimeout(() => { if (statusEl) statusEl.textContent = ''; }, 6000);
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Fout: ' + (err.message || '?');
  }
};

// ── Detail-panel: klik op portret ────────────────────────────────────────────

function _combatSelectCombatant(id) {
  _selectedCombatantId = id || null;
  const panel = document.getElementById('co-detail-panel');
  if (!panel) return;
  if (!id) { panel.classList.add('hidden'); return; }

  const c = _combat?.combatants?.find(x => x.id === id);
  if (!c) { panel.classList.add('hidden'); return; }

  const isDM = window.app?.isDM?.();
  const hp    = hpStatus(c.hp, c.maxHp);
  const hpPct = c.maxHp > 0 ? Math.max(0, Math.min(100, (c.hp / c.maxHp) * 100)) : 0;

  const isDying = (c.hp || 0) <= 0 && c.type === 'player';
  const ds = c.deathSaves || { successes: 0, failures: 0 };
  const deathSaves = isDying ? `
    <div class="co-death-saves" style="margin-top:4px">
      <span class="co-ds-label">Death saves</span>
      <div class="co-ds-track">
        ${[0,1,2].map(i => `<span class="co-ds-dot${i < ds.successes ? ' co-ds-s' : ''}">●</span>`).join('')}
        <span class="co-ds-sep">·</span>
        ${[0,1,2].map(i => `<span class="co-ds-dot${i < ds.failures  ? ' co-ds-f' : ''}">●</span>`).join('')}
      </div>
      <button class="co-ds-btn co-ds-yes" onclick="window.dmPanel.combatDeathSave('${escArg(c.id)}','success')">${icon('check')}</button>
      <button class="co-ds-btn co-ds-no"  onclick="window.dmPanel.combatDeathSave('${escArg(c.id)}','failure')">${icon('x')}</button>
      <button class="co-ds-btn co-ds-nat" title="Natuurlijke 20: staat op met 1 HP" onclick="window.dmPanel.combatDeathSave('${escArg(c.id)}','nat20')">20</button>
      <button class="co-ds-btn co-ds-nat co-ds-nat1" title="Natuurlijke 1: telt als twee failures" onclick="window.dmPanel.combatDeathSave('${escArg(c.id)}','nat1')">1</button>
      <button class="co-ds-btn co-ds-rst" onclick="window.dmPanel.combatDeathSave('${escArg(c.id)}','reset')">↺</button>
    </div>` : '';

  const presetMonster = c.presetId ? _monsters.find(x => x.id === c.presetId) : null;
  const hasStatblock = _hasStatblock(presetMonster) || _hasStatblock({ statblock: c.statblock });

  panel.innerHTML = `
    <div class="co-detail-name">
      <span class="co-type-dot ${c.type === 'player' ? 'co-type-player' : c.type === 'ally' ? 'co-type-ally' : c.type === 'summon' ? 'co-type-summon' : 'co-type-monster'}" style="width:10px;height:10px;flex-shrink:0"></span>
      ${esc(c.name)}
      ${isDM ? `
        <label class="co-init-wrap" style="margin-left:8px;font-size:11px">AC
          <input class="co-init-input" type="number" value="${esc(acGetal(c.ac))}" placeholder="—"
            title="Armor Class — aanpasbaar, want Haste, Shield en Mage Armor veranderen 'm"
            onchange="window.dmPanel.combatAcChange('${escArg(c.id)}',this.value)" style="width:44px">
        </label>
        <label class="co-init-wrap" style="font-size:11px">Initiative
          <input class="co-init-input" type="number" value="${c.initiative}"
            onchange="window.dmPanel.combatInitChange('${escArg(c.id)}',this.value)" style="width:44px">
        </label>
        ${hasStatblock ? `<button class="co-statblock-btn" onclick="window.dmPanel.combatStatblock('${escArg(c.id)}')" title="Statblock">${icon('clipboard-list')}</button>` : ''}
        <button class="co-remove-btn" onclick="window.dmPanel.combatRemove('${escArg(c.id)}');window.dmPanel.combatSelectCombatant(null)" title="Verwijder">${icon('x')}</button>
      ` : ''}
      <button class="co-detail-close" onclick="window.dmPanel.combatSelectCombatant(null)">${icon('x')}</button>
    </div>
    <div class="co-hp-row">
      <div class="co-hp-slider-wrap">
        <div class="co-hp-bar-wrap"><div class="co-hp-bar ${hp.cls}" id="co-hp-fill-${esc(c.id)}" style="width:${hpPct}%"></div></div>
        <input class="co-hp-slider" type="range" min="0" max="${c.maxHp}" value="${Math.max(0, Math.min(c.maxHp, c.hp))}"
          title="Sleep om HP te zetten"
          oninput="window.dmPanel.combatHpSlide('${escArg(c.id)}',this.value,false)"
          onchange="window.dmPanel.combatHpSlide('${escArg(c.id)}',this.value,true)"
          onclick="event.stopPropagation()">
      </div>
      <input class="co-hp-input" id="co-hp-num-${esc(c.id)}" type="number" value="${c.hp}"
        onchange="window.dmPanel.${isDM ? 'combatHpInput' : 'playerHpInput'}('${escArg(c.id)}',this.value)">
      <span class="co-hp-max">/${c.maxHp}</span>
    </div>
    ${isDM ? `
    <div class="co-dmg-row">
      <input id="co-dmg-input-${esc(c.id)}" class="co-dmg-input" type="number" min="0"
        onkeydown="if(event.key==='Enter')window.dmPanel.combatApplyDamage('${escArg(c.id)}')">
      <button class="co-ctrl-btn co-ctrl-danger" onclick="window.dmPanel.combatApplyDamage('${escArg(c.id)}')" title="Schade toepassen">${icon('sword')} Schade</button>
      <button class="co-ctrl-btn co-ctrl-heal" onclick="window.dmPanel.combatApplyHeal('${escArg(c.id)}')" title="Genezen">+ Genezen</button>
      <button class="co-ctrl-btn co-ctrl-thp" onclick="window.dmPanel.combatApplyThp('${escArg(c.id)}')"
        title="Temporary HP — stapelen niet; het hoogste bedrag geldt">${icon('shield')} THP${c.tempHp ? ` (${c.tempHp})` : ''}</button>
    </div>
    ${_condControl(c, true)}
    ` : _condControl(c, false)}
    ${deathSaves}
  `;
  panel.classList.remove('hidden');
};

// Combat overlay — zichtbaar voor iedereen tijdens gevecht
// ── Tafelscherm (tablet): eigen gevechtsweergave ────────────────────────────
// De tablet is geen DM en geen speler: hij kreeg daarom de spelerslayout met
// tabbladen, die de kiosk-CSS vervolgens volledig verborg — resultaat was een
// leeg (wit) scherm. Deze weergave is doelbewust eigen: battle map groot,
// beurtvolgorde als strip eronder, geen bedieningsknoppen.

// Vage gezondheidsstaat: op het gedeelde scherm horen spelers geen exacte
// monster-HP te zien. Spelers zelf tonen we wél gewoon hun cijfers.
function _coVaagHp(hp, maxHp, c) {
  if (c && c.hpStaat) return c.hpStaat;
  if (!maxHp || maxHp <= 0) return '';
  return hpStatus(hp, maxHp).label;   // zelfde ladder als het spelersscherm
}

function _coDisplayHtml(combat, currentLabel) {
  const cs   = combat.combatants || [];
  const turn = combat.currentTurn;

  // Wie is hierna? Monsters met dezelfde initiative gaan samen aan de beurt, dus
  // de volgende is niet per se het kaartje ernaast — we slaan de rest van de
  // huidige beurtgroep over. Zo weet de speler die zo aan zet is dat op tijd.
  const huidig = cs[turn];
  // Alle deelnemers die deze beurt delen (monsters met gelijke initiative gaan
  // samen). Bepaalt hoe ver de streep boven de kaartjes doorloopt.
  const inBeurt = (c2) => c2 && huidig && (
    c2 === huidig ||
    (huidig.type === 'monster' && c2.type === 'monster' && c2.initiative === huidig.initiative)
  );
  let volgende = null;
  for (let k = 1; k <= cs.length; k++) {
    const j  = (turn + k) % cs.length;
    const c2 = cs[j];
    if (!c2) continue;
    if (!inBeurt(c2)) { volgende = j; break; }
  }

  const strip = cs.map((c, i) => {
    const isMonster = c.type === 'monster';
    const uit       = (c.hp ?? 0) <= 0;
    // Op het tafelscherm kijkt iedereen mee, dus ook spelers-HP blijft vaag —
    // exacte cijfers van een ander horen daar niet. De balk mag blijven: die
    // toont een verhouding, geen getal. Zijn eigen precieze HP ziet een speler
    // op zijn eigen scherm.
    const staat = _coVaagHp(c.hp, c.maxHp, c);
    const pct = c.hpPct !== undefined ? c.hpPct
              : (c.maxHp ? Math.max(0, Math.min(100, ((c.hp ?? 0) / c.maxHp) * 100)) : 0);
    // Streep boven de actieve vakjes. Loopt door over de tussenruimte wanneer de
    // buurman óók aan de beurt is, zodat je in één blik ziet hoeveel deelnemers
    // deze beurt delen. Een pijl was daar dubbelzinnig: die leek naar één
    // kaartje te wijzen terwijl er drie tegelijk aan zet waren.
    const actief = inBeurt(c);
    const klas = [
      'co-disp-pion',
      `co-disp-pion--${esc(c.type || 'monster')}`,
      actief ? 'is-beurt' : '',
      actief && inBeurt(cs[i + 1]) ? 'beurt-door-rechts' : '',
      i === volgende ? 'is-volgende' : '',
      uit ? 'is-uit' : '',
    ].filter(Boolean).join(' ');
    return `
      <div class="${klas}">
        ${c.imageId
          ? `<div class="co-disp-pion-portret" style="background-image:url('${api.thumbUrl(c.imageId)}')"></div>`
          : `<div class="co-disp-pion-portret co-disp-pion-portret--leeg">${icon(isMonster ? 'skull' : 'user')}</div>`}
        <span class="co-disp-pion-naam" title="${esc(c.name || '')}">${esc(c.name || '—')}</span>
        ${staat ? `<span class="co-disp-pion-staat">${esc(staat)}</span>` : ''}
        ${!isMonster && c.maxHp ? `<span class="co-disp-pion-bar"><i style="width:${pct}%"></i></span>` : ''}
      </div>`;
  }).join('');

  return `
    <div class="co-disp">
      <div class="co-disp-head">
        <span class="co-disp-ronde">Ronde ${combat.round || 1}</span>
        <span class="co-disp-beurt${(String(currentLabel || '').match(/ \+ /g) || []).length >= 2 ? ' co-disp-beurt--groep' : ''}">${icon('chevron-right')} <span>${esc(currentLabel || '—')}</span></span>
      </div>
      <canvas id="combat-canvas" class="co-canvas co-disp-canvas"></canvas>
      <div class="co-disp-strip">${strip || '<div class="co-disp-leeg">Nog geen combatants</div>'}</div>
    </div>`;
}

function _renderCombatOverlay(combat) {
  const overlay = document.getElementById('combat-overlay');
  if (!overlay) return;

  if (!combat?.active) {
    overlay.classList.add('hidden');
    overlay.classList.remove('minimized');
    overlay.querySelector('.co-backdrop-el')?.remove();
    overlay.classList.remove('co-has-backdrop');
    return;
  }
  const wasHidden = overlay.classList.contains('hidden');
  overlay.classList.remove('hidden');

  const isDM      = window.app?.isDM?.();
  const isDisplay = !!window._isDisplayMode;
  overlay.classList.toggle('co-display', isDisplay);

  // DM en tafelscherm zien altijd het volledige scherm. Een speler houdt het
  // klein tenzij hij het zelf openklapte — ook als het gevecht net begint of
  // als er een beurt verder gaat: de vlag onthoudt die keuze over elke
  // hertekening heen.
  if (isDM || isDisplay) {
    overlay.classList.remove('minimized');
  } else {
    overlay.classList.toggle('minimized', !_coSpelerOpen);
  }

  // Stop canvas loop before rebuilding DOM
  canvasStop();

  const inner = document.getElementById('combat-modal-inner');
  if (!inner) return;
  if (isDM) _ensureCondDatalist();

  // Titel = de naam van de encounter, als het gevecht er een heeft. Staat die
  // lijst nog niet in het geheugen, dan halen we 'm eenmalig op en renderen
  // opnieuw — vandaar de vlag, anders blijft hij zichzelf aanroepen.
  let encNaam = '';
  if (combat.encounterId) {
    const enc = _encounters.find(e => e.id === combat.encounterId);
    if (enc) encNaam = enc.name || '';
    else if (!_encLadenVoorTitel) {
      _encLadenVoorTitel = true;
      api.listEncounters().then(list => { _encounters = list || []; _renderCombatOverlay(_combat); }).catch(() => {});
    }
  }
  const cs        = combat.combatants;
  const turn      = combat.currentTurn;
  const current   = cs[turn];
  const turnGroup = _getTurnGroup(cs, turn);
  const groupNames = turnGroup.map(i => cs[i]?.name).filter(Boolean);
  const currentLabel = groupNames.length > 1 ? groupNames.join(' + ') : (current?.name || '—');
  // Ben ík aan zet? Dan licht het geminimaliseerde balkje op. Bewust géén
  // openklappen: dat onderbreekt waar de speler mee bezig is (een spreuk
  // opzoeken, zijn boedel nakijken) en aan tafel staat het toch al op het
  // tafelvenster. Een balkje dat om aandacht vraagt is genoeg.
  const _mijnId = window.app?.state?.characterId;
  const isMijnBeurt = !!_mijnId && turnGroup.some(i => cs[i]?.entityId === _mijnId);
  const _aanZet = !isDM && !isDisplay && isMijnBeurt;
  if (_aanZet && !overlay.classList.contains('co-mijn-beurt')) { window._overgang?.tril('beurt'); window._hoor?.('beurt'); }   // je telefoon ligt naast je bord
  overlay.classList.toggle('co-mijn-beurt', _aanZet);

  // Compute initiative groups for visual grouping
  const initGroups = new Map();
  cs.forEach((c, i) => {
    const key = c.initiative;
    if (!initGroups.has(key)) initGroups.set(key, []);
    initGroups.get(key).push(i);
  });

  // Hier stond 117 regels markup voor een **rijenlijst** met per deelnemer
  // zijn initiative, een HP-invoerveld en conditie-chips. Die lijst is bij de
  // overstap naar het canvas vervangen en wordt sindsdien nergens meer in de
  // DOM gezet — hij werd alleen nog opgebouwd en weggegooid, bij elke
  // hertekening van het gevecht. Weg dus.
  //
  // De beurtvolgorde staat nu alleen nog als penning op de token (de plaats
  // in de rij, niet de initiative-waarde). Dat is geen dubbeling: het canvas
  // zet spelers links en monsters rechts, en sorteert die laatste op dreiging
  // — de volgorde is dus nergens anders uit af te lezen.

  // Sla gevecht op voor tab-switching na re-renders
  _lastCombat = combat;

  // Het gevechtslog stond hier als uitklappaneel, maar tijdens het spelen stond
  // het vooral in de weg. Het wordt server-side nog gewoon bijgehouden en bij
  // het beëindigen stilzwijgend als (DM-only) sessielog-regel aan de actieve
  // akte gehangen — zie _dumpCombatLog in routes/api.js.

  // **Geen backdrop meer achter het gevecht.** Een foto onder de overlay zag er
  // goed uit op een stilstaand scherm, maar tijdens het spelen staan daar de
  // namen, de HP-balken en de tokens overheen — en die werden er slecht
  // leesbaar van. Het canvas-thema doet het sfeerwerk: dat kleurt alleen de
  // ondergrond en de deeltjes en blijft dus ónder de tekst.
  // Hier blijft één regel staan om een backdrop van vóór deze wijziging weg te
  // halen; `backdropId` op een gevecht wordt niet meer gezet.
  overlay.querySelector('.co-backdrop-el')?.remove();
  overlay.style.background = '';
  overlay.classList.remove('co-has-backdrop');

  inner.innerHTML = isDisplay ? _coDisplayHtml(combat, currentLabel) : `
    <div class="co-header">
      <!-- De DM ziet de naam van zijn encounter; een speler leest daar alleen
           "Gevecht". Die naam is een werktitel van de DM ("Onder het Nieuwe
           Vlashuis") en zegt de spelers soms meer dan de bedoeling is — en op
           een balkje van één regel voegt hij niets toe. -->
      ${isDM
        ? (encNaam ? `<span class="co-title">${icon('swords')} ${esc(encNaam)}</span>` : '')
        : `<span class="co-title">${icon('swords')} <span class="co-title-woord">Gevecht</span></span>`}
      ${isDM ? '' : `
        <span class="co-round">Ronde ${combat.round}</span>
        <!-- Ben je zelf aan zet, dan is dát het bericht — niet de hele
             beurtgroep, waar je je eigen naam uit moet vissen. -->
        <span class="co-current-name">▶ ${isMijnBeurt ? 'Jij bent aan zet' : esc(currentLabel)}</span>
        ${cs.some(c => c.entityId === _mijnId) ? `<button type="button" class="bt-knop bt-knop--balk" onclick="event.stopPropagation(); window._beurt?.open()">${isMijnBeurt ? 'Jij bent aan zet' : 'Jouw beurt'}</button>` : ''}`}
      <!-- De hulptekst "gevecht" bestond wel, maar er zat nergens een knop aan:
           je kon hem alleen vinden door in de instellingen te gaan zoeken. -->
      <span class="co-help" onclick="event.stopPropagation()">${helpBtn('gevecht')}</span>
      <button class="co-minimize-btn" onclick="document.getElementById('combat-overlay').classList.contains('minimized')?window.dmPanel.combatExpand():window.dmPanel.combatMinimize()" title="Minimaliseren/maximaliseren">▼</button>
      ${isDM ? `<button class="co-end-btn" onclick="event.stopPropagation();window.dmPanel.combatEnd()" title="Gevecht beëindigen">${icon('x')}</button>` : ''}
    </div>
    ${isDM ? `
      <canvas id="combat-canvas" class="co-canvas"></canvas>
      <div class="co-turn-controls">
        <div class="co-tc-links">
          <button class="co-ctrl-btn co-ctrl-ghost co-add-btn" onclick="window.dmPanel.combatAddForm()" title="Deelnemer toevoegen">${icon('plus')}</button>
        </div>
        <div class="co-tc-midden">
          ${!combat.winner ? `
            <button class="co-ctrl-btn co-ctrl-ghost co-beurt-btn" onclick="window.dmPanel.combatPrevTurn()" title="Vorige beurt">${icon('chevron-left')}</button>
            <span class="co-beurt-ronde">Ronde ${combat.round}</span>
            <button class="co-ctrl-btn co-ctrl-primary co-beurt-btn" onclick="window.dmPanel.combatNextTurn()" title="Volgende beurt">${icon('chevron-right')}</button>
          ` : '<span class="co-beurt-ronde">Gevecht beslist</span>'}
        </div>
        <div class="co-tc-rechts">
          <button class="co-ctrl-btn co-win-btn"  onclick="window.dmPanel.combatSetWinner('players')"  title="Spelers winnen" style="${combat.winner === 'players'  ? 'opacity:1' : 'opacity:0.55'}">${icon('star')}</button>
          <button class="co-ctrl-btn co-lose-btn" onclick="window.dmPanel.combatSetWinner('monsters')" title="Monsters winnen" style="${combat.winner === 'monsters' ? 'opacity:1' : 'opacity:0.55'}">${icon('skull')}</button>
          ${combat.winner ? `<button class="co-ctrl-btn co-ctrl-ghost" onclick="window.dmPanel.combatSetWinner(null)" title="Reset winnaar">${icon('refresh-cw')}</button>` : ''}
        </div>
      </div>
      <div id="co-add-form" class="co-add-form hidden">
        <div class="co-add-row">
          <select id="co-add-type" class="co-select" onchange="window.dmPanel.combatAddTypeChange(this.value)">
            <option value="monster">Monster</option>
            <option value="summon">Summon</option>
            <option value="ally">Medestander</option>
            <option value="player">Speler</option>
          </select>
          <button class="co-ctrl-btn co-ctrl-ghost" onclick="window.dmPanel.combatAddCancel()">${icon('x')}</button>
        </div>
        ${_monsters.length > 0 ? `
        <div id="co-add-preset-row" class="co-add-row">
          <select id="co-add-preset" class="co-select" style="flex:1" onchange="window.dmPanel.combatAddPresetChange(this.value)">
            <option value="">— Handmatig invoeren —</option>
            ${_monsters.map(m => `<option value="${esc(m.id)}">${esc(m.name)} (HP ${m.maxHp})</option>`).join('')}
          </select>
        </div>` : ''}
        <div class="co-add-row">
          <input id="co-add-name" class="co-input" placeholder="Naam…"
            onkeydown="if(event.key==='Enter')window.dmPanel.combatAddSubmit()">
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Initiative</span>
            <input id="co-add-init" class="co-input co-input-sm" type="number" value="10">
          </label>
          <label class="dm-labeled-input">
            <span class="dm-input-lbl">Max HP</span>
            <input id="co-add-maxhp" class="co-input co-input-sm" type="number" value="10">
          </label>
          <button class="co-ctrl-btn co-ctrl-primary" onclick="window.dmPanel.combatAddSubmit()" title="Toevoegen">${icon('plus')}</button>
        </div>
      </div>
      <div id="co-detail-panel" class="co-detail-panel hidden"></div>
      <div id="co-dm-emote-bar" class="co-emote-bar"></div>
    ` : `
      <!-- Speler: alleen het gevecht.
           Hier zaten ook Stats, Spreuken en Items. Die herhaalden het
           spelerstabblad, en dat had zin toen dit scherm de hele telefoon
           vulde en je er niet uit kon. Nu er een tafelvenster is kijkt de
           speler dáár naar het gevecht en houdt hij zijn eigen scherm vrij;
           dit venster staat standaard klein en hoeft dus niets te herhalen. -->
      <div class="co-tab-panel" id="co-tab-gevecht">
        <canvas id="combat-canvas" class="co-canvas"></canvas>
        <div id="co-detail-panel" class="co-detail-panel hidden"></div>
        <div id="co-emote-bar" class="co-emote-bar"></div>
      </div>
    `}
  `;

  // Tafelscherm: haal het actieve kaartje in beeld. Bij heel veel deelnemers
  // past de strip niet meer, ook niet gekrompen — dan moet in elk geval te zien
  // zijn wie er aan de beurt is. We verzetten alleen scrollLeft van de strip
  // zelf, zodat de pagina eromheen niet meebeweegt.
  if (isDisplay) {
    const strip  = inner.querySelector('.co-disp-strip');
    const actief = strip?.querySelector('.co-disp-pion.is-beurt');
    if (strip && actief && strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = Math.max(0,
        actief.offsetLeft - (strip.clientWidth - actief.offsetWidth) / 2);
    }
  }

  // Start canvas animation loop (alleen als het canvas zichtbaar is)
  if (_combatOverlayTab === 'gevecht' || isDM || isDisplay) {
    const canvasEl = document.getElementById('combat-canvas');
    if (canvasEl) canvasInit(canvasEl, combat);
  }

  // Herstel detail-panel als een combatant geselecteerd was
  if (_selectedCombatantId && !isDisplay) _combatSelectCombatant(_selectedCombatantId);

  // Emote-balken asynchroon vullen (het tafelscherm heeft geen emote-balk)
  if (isDM) {
    _populateDmEmoteBar(combat).catch(() => {});
  } else if (_combatOverlayTab === 'gevecht' && !isDisplay) {
    _populateEmoteBar(combat).catch(() => {});
  }

  // Entrance-animatie alleen bij het openen (niet bij elke HP-update)
  if (wasHidden) {
    const combatModal = overlay.querySelector('.combat-modal');
    if (combatModal) {
      combatModal.classList.remove('co-entering');
      void combatModal.offsetHeight; // force reflow om animatie te herstarten
      combatModal.classList.add('co-entering');
    }
  }
};

// ── Combat overlay tab-switching ──────────────────────────────────────────────

window._setCombatOverlayTab = async (tab) => {
  _combatOverlayTab = tab;
  // Knoppen bijwerken
  document.querySelectorAll('#co-tabs .co-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  // Panelen tonen/verbergen
  document.querySelectorAll('.co-tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `co-tab-${tab}`);
  });
  // Canvas & emotes beheren
  if (tab === 'gevecht') {
    const canvasEl = document.getElementById('combat-canvas');
    if (canvasEl && _lastCombat) {
      canvasStop();
      canvasInit(canvasEl, _lastCombat);
    }
    _populateEmoteBar(_lastCombat).catch(() => {});
  } else {
    canvasStop();
    await _loadCombatCharTab(tab);
  }
};

async function _loadCombatCharTab(tab) {
  const charId = window.app?.state?.characterId;
  const panel  = document.getElementById(`co-tab-${tab}`);
  if (!panel) return;
  if (!charId) {
    panel.innerHTML = '<p class="co-char-err">Geen karakter geselecteerd.</p>';
    return;
  }
  panel.innerHTML = '<div class="co-char-loading">Laden…</div>';
  try {
    if (tab === 'personage') {
      const [profile, hpData, traits] = await Promise.all([
        api.getPlayerProfile(charId).catch(() => ({})),
        api.getPlayerHp(charId).catch(() => ({ current: null, max: null })),
        api.getPlayerTraits(charId).catch(() => []),
      ]);
      panel.innerHTML = _buildCombatPersonagePanel(profile, hpData, _lastCombat, charId, traits);
      _attachCombatTraitAccordionListeners(panel);
    } else if (tab === 'spreuken') {
      const [slots, spells, profile] = await Promise.all([
        api.getPlayerSpellSlots(charId).catch(() => ({})),
        api.getPlayerSpells(charId).catch(() => []),
        api.getPlayerProfile(charId).catch(() => ({})),
      ]);
      panel.innerHTML = _buildCombatSpreukenPanel(slots, spells, charId, profile);
      _attachCombatSpellAccordionListeners(panel);
    } else if (tab === 'knapzak') {
      const [simpleItems, currency, ownership, voorwerpen] = await Promise.all([
        api.getPlayerItems(charId).catch(() => []),
        api.getPlayerCurrency(charId).catch(() => ({ fl: 0, kn: 0, cl: 0 })),
        api.getItemOwnership().catch(() => ({ owners: {} })),
        api.listEntities('voorwerpen').catch(() => []),
      ]);
      panel.innerHTML = _buildCombatKnapzakPanel(simpleItems, currency, ownership, voorwerpen, charId);
    }
  } catch (e) {
    panel.innerHTML = `<p class="co-char-err">Fout bij laden: ${esc(String(e?.message || e))}</p>`;
  }
};

function _buildCombatPersonagePanel(profile, hpData, combat, charId, traits) {
  const _ab      = (ab) => parseInt(profile[ab]) || 10;
  const _mod     = (ab) => Math.floor((_ab(ab) - 10) / 2);
  const _modStr  = (ab) => { const m = _mod(ab); return (m >= 0 ? '+' : '') + m; };
  let _skillProfs = {};
  try { _skillProfs = JSON.parse(profile.skillProfs || '{}'); } catch {}
  let _skillAdj = {};
  try { _skillAdj = JSON.parse(profile.skillAdj || '{}'); } catch {}
  const _saveProfs    = new Set((profile.saveProfs || '').split(',').filter(Boolean));
  const _profBonusNum = parseInt(profile.profBonus) || 0;
  const _percProf     = _skillProfs['perception'] || null;
  const _passivePerc  = 10 + _mod('wis') + (_percProf === 'expert' ? _profBonusNum * 2 : _percProf === 'prof' ? _profBonusNum : 0);

  const hp    = typeof hpData.current === 'number' ? hpData.current : null;
  const maxHp = typeof hpData.max     === 'number' ? hpData.max     : null;
  const hpPct = hp !== null && maxHp ? Math.max(0, Math.min(100, hp / maxHp * 100)) : 0;
  const hpCls = hpPct > 75 ? 'hp-healthy' : hpPct > 50 ? 'hp-lightly' : hpPct > 25 ? 'hp-wounded' : hpPct > 0 ? 'hp-critical' : 'hp-down';

  const myCombatant = combat?.combatants?.find(c => c.entityId === charId);
  const conditions  = myCombatant?.conditions || [];

  const _skillBonus = (skill) => {
    const prof = _skillProfs[skill.key] || null;
    const adj  = _skillAdj[skill.key]  || 0;
    return _mod(skill.ab) + (prof === 'expert' ? _profBonusNum * 2 : prof === 'prof' ? _profBonusNum : 0) + adj;
  };

  const absHtml = ['str','dex','con','int','wis','cha'].map(ab => {
    const isProf       = _saveProfs.has(ab);
    const saveBonus    = _mod(ab) + (isProf ? _profBonusNum : 0);
    const saveBonusStr = (saveBonus >= 0 ? '+' : '') + saveBonus;
    return `
      <div class="co-ability-card">
        <div class="co-ability-label">${_CO_AB_LABELS[ab]}</div>
        <div class="co-ability-score">${_ab(ab)}</div>
        <div class="co-ability-mod">${_modStr(ab)}</div>
        <div class="co-ability-save${isProf ? ' prof' : ''}" title="Saving throw: ${saveBonusStr}">${saveBonusStr}</div>
      </div>`;
  }).join('');

  const skillsHtml = _CO_SKILLS.map(skill => {
    const prof     = _skillProfs[skill.key] || null;
    const bonus    = _skillBonus(skill);
    const bonusStr = (bonus >= 0 ? '+' : '') + bonus;
    const adjVal   = _skillAdj[skill.key] || 0;
    const adjCls   = adjVal > 0 ? ' skill-bonus--buff' : adjVal < 0 ? ' skill-bonus--nerf' : '';
    return `<div class="co-skill-row">
      <span class="co-skill-prof-dot${prof ? ' ' + prof : ''}"></span>
      <span class="co-skill-bonus${adjCls}">${bonusStr}</span>
      <span class="co-skill-name">${skill.label}</span>
      <span class="co-skill-ab">${skill.ab.toUpperCase()}</span>
    </div>`;
  }).join('');

  const condHtml = conditions.length ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('zap')} Actieve condities</div>
      <div class="co-active-conds">${conditions.map(cid => {
        const cond = CONDITIONS.find(x => x.id === cid);
        return cond ? `<span class="co-cond-chip" title="${esc(cond.desc)}">${esc(cond.label)}</span>` : '';
      }).join('')}</div>
    </div>` : '';

  // ── Weapons & Damage Cantrips ──
  let weapons = [];
  try { weapons = JSON.parse(profile.weapons || '[]'); } catch {}
  const weaponsHtml = weapons.length ? `
    <div class="co-weapons-table">
      <div class="co-weapons-header">
        <span class="co-wh-name">Naam</span>
        <span class="co-wh-atk">Aanval / DC</span>
        <span class="co-wh-dmg">Schade &amp; Type</span>
        <span class="co-wh-notes">Notities</span>
      </div>
      ${weapons.map(w => `
      <div class="co-weapon-row">
        <span class="co-w-name">${esc(w.name || '—')}</span>
        <span class="co-w-atk">${esc(w.atk  || '—')}</span>
        <span class="co-w-dmg">${esc(w.dmg  || '—')}</span>
        <span class="co-w-notes">${esc(w.notes || '')}</span>
      </div>`).join('')}
    </div>` : '<p class="co-char-empty">Geen wapens of cantrips geconfigureerd.</p>';

  // ── Kenmerken & Eigenschappen ──
  const pinnedTraits = Array.isArray(traits) ? traits : [];
  const _traitLevel = t => {
    const m = (t.meta || '').match(/Niv\.\s*(\d+)/i);
    return m ? parseInt(m[1]) : (t.source === 'phb-feats' ? 99 : 0);
  };
  const sortedTraits = [...pinnedTraits].sort((a, b) =>
    _traitLevel(a) - _traitLevel(b) || (a.name || '').localeCompare(b.name || ''));

  const traitsHtml = sortedTraits.length ? sortedTraits.map(t => {
    const maxUses = t.maxUses || 0;
    const curUses = t.currentUses || 0;
    const dotsHtml = maxUses > 0 ? `
      <span class="trait-uses-dots">
        ${Array.from({length: maxUses}, (_, i) =>
          `<span class="spell-slot-dot ${i < curUses ? 'used' : 'free'}" title="${i < curUses ? 'Verbruikt' : 'Vrij'}"></span>`
        ).join('')}
        <span class="trait-uses-count">${curUses}/${maxUses}</span>
      </span>` : '';
    return `
    <details class="player-trait-accordion co-trait-accordion">
      <summary class="player-pinned-spell-summary">
        <span class="player-pinned-spell-chevron">▾</span>
        <span class="player-pinned-spell-name">${esc(t.name)}</span>
        ${t.meta ? `<span class="player-pinned-spell-meta">${esc(t.meta)}</span>` : ''}
        ${dotsHtml}
      </summary>
      <div class="player-spell-accordion-body"
        data-trait-index="${esc(t.index || '')}"
        data-trait-source="${esc(t.source || 'custom')}"
        data-trait-desc="${esc(t.desc || '')}"
        data-trait-id="${esc(t.id)}"
        data-loaded="false">
        <p class="player-spell-loading-text">Laden…</p>
      </div>
    </details>`;
  }).join('') : '<p class="co-char-empty">Geen kenmerken vastgezet.</p>';

  return `
    <div class="co-char-strip">
      <div class="co-cs-item"><span class="co-cs-label">AC</span><span class="co-cs-val">${esc(profile.ac ?? '—')}</span></div>
      <div class="co-cs-item"><span class="co-cs-label">Speed</span><span class="co-cs-val">${esc(profile.speed ?? '—')}</span></div>
      <div class="co-cs-item"><span class="co-cs-label">Init</span><span class="co-cs-val">${esc(profile.initiative ?? '—')}</span></div>
      <div class="co-cs-item"><span class="co-cs-label">Prof</span><span class="co-cs-val">${_profBonusNum > 0 ? '+' + _profBonusNum : '—'}</span></div>
      <div class="co-cs-item"><span class="co-cs-label">PP</span><span class="co-cs-val">${_passivePerc}</span></div>
      <div class="co-cs-item"><span class="co-cs-label">HP</span><span class="co-cs-val ${hpCls}">${hp ?? '—'}/${maxHp ?? '—'}</span></div>
    </div>
    ${condHtml}
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('dice',{cls:'icon-gi'})} Ability Scores & Saving Throws</div>
      <div class="co-ability-grid">${absHtml}</div>
    </div>
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('target')} Skills</div>
      <div class="co-skills-list">${skillsHtml}</div>
    </div>
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('swords')} Weapons &amp; Damage Cantrips</div>
      ${weaponsHtml}
    </div>
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('sparkles')} Kenmerken &amp; Eigenschappen</div>
      <div class="co-traits-list">${traitsHtml}</div>
    </div>
  `;
};

function _buildCombatSpreukenPanel(slots, spells, charId, profile = {}) {
  const lvls = [1,2,3,4,5,6,7,8,9];
  const slotsHtml = lvls.map(lvl => {
    const slot = slots[lvl];
    if (!slot || slot.max === 0) return '';
    const dots = Array.from({ length: slot.max }, (_, i) => {
      const used = i < slot.used;
      return `<button class="spell-slot-dot ${used ? 'used' : 'free'}"
        onclick="window._coCombatToggleSlot(${lvl},${i},'${escArg(charId)}')"
        title="${used ? 'Verbruikt — klik om vrij' : 'Vrij — klik om te verbruiken'}"></button>`;
    }).join('');
    return `<div class="player-dash-slot-row">
      <span class="player-dash-slot-level">Niv. ${lvl}</span>
      <div class="player-dash-slot-dots">${dots}</div>
      <span class="player-dash-slot-count">${slot.used}/${slot.max}</span>
    </div>`;
  }).filter(Boolean).join('');

  const hasSlots    = !!slotsHtml;
  // De spells-lijst IS de gepinde lijst — geen extra .pinned filter nodig
  const pinnedSpells = Array.isArray(spells) ? [...spells].sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || (a.name || '').localeCompare(b.name || '')) : [];

  const spellAccordionsHtml = pinnedSpells.map(s => `
    <details class="player-spell-accordion co-spell-accordion">
      <summary class="player-pinned-spell-summary">
        <span class="player-pinned-spell-chevron">▾</span>
        <span class="player-pinned-spell-level-badge">${s.level === 0 ? 'C' : s.level || '?'}</span>
        <span class="player-pinned-spell-name">${esc(s.name)}</span>
        ${s.school ? `<span class="player-pinned-spell-meta">${esc(s.school)}</span>` : ''}
        ${s.concentration ? '<span class="spell-badge spell-badge--conc">C</span>' : ''}
        ${s.ritual        ? '<span class="spell-badge spell-badge--ritual">R</span>' : ''}
      </summary>
      <div class="player-spell-accordion-body"
        data-spell-index="${esc(s.index || '')}"
        data-spell-source="${esc(s.source || '')}"
        data-spell-desc="${esc(s.desc || '')}"
        data-loaded="false">
        <p class="player-spell-loading-text">Laden…</p>
      </div>
    </details>`).join('');

  const saveDC    = profile.spellSaveDC     != null ? profile.spellSaveDC     : null;
  const atk       = profile.spellAttackBonus != null ? profile.spellAttackBonus : null;
  const spellStatsHtml = (saveDC != null || atk != null) ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('target')} Spreukwaarden</div>
      <div class="co-spell-stats-row">
        ${saveDC != null ? `<div class="co-spell-stat"><span class="co-spell-stat-label">Spreuk Redding DC</span><span class="co-spell-stat-val">${saveDC}</span></div>` : ''}
        ${atk    != null ? `<div class="co-spell-stat"><span class="co-spell-stat-label">Spreuk Aanvalsbonus</span><span class="co-spell-stat-val">${atk >= 0 ? '+' : ''}${atk}</span></div>` : ''}
      </div>
    </div>` : '';

  return `
    ${spellStatsHtml}
    ${hasSlots ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('zap')} Spreukslots</div>
      <div class="player-dash-spell-slots">${slotsHtml}</div>
    </div>` : '<p class="co-char-empty">Geen spreukslots geconfigureerd.</p>'}
    ${pinnedSpells.length ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('pin')} Gepinde spreuken</div>
      <div class="co-spell-accordions">${spellAccordionsHtml}</div>
    </div>` : ''}
  `;
};

function _buildCombatKnapzakPanel(simpleItems, currency, ownership, voorwerpen, charId) {
  const myItemMap = {};
  for (const [itemId, ownerData] of Object.entries(ownership.owners || {})) {
    if (Array.isArray(ownerData)) {
      const entry = ownerData.find(o => o.characterId === charId);
      if (entry && (entry.qty || 1) > 0) myItemMap[itemId] = entry.qty || 1;
    } else if (ownerData?.characterId === charId) {
      myItemMap[itemId] = null;
    }
  }
  const myItems   = voorwerpen.filter(item => item.id in myItemMap);
  const cNames    = window._muntNamen();

  // Eén minteken vooraan bij een schuld — zie `window._muntDelen` in app.js.
  const _cd = window._muntDelen(currency);
  const currencyHtml = `
    <div class="co-currency-row">
      <span class="co-currency-item"><span class="co-currency-label">${esc(cNames.fl)}</span><span class="co-currency-val">${_cd.negatief ? '−' : ''}${_cd.fl}</span></span>
      <span class="co-currency-item"><span class="co-currency-label">${esc(cNames.kn)}</span><span class="co-currency-val">${_cd.kn}</span></span>
      <span class="co-currency-item"><span class="co-currency-label">${esc(cNames.cl)}</span><span class="co-currency-val">${_cd.cl}</span></span>
    </div>`;

  const claimedHtml = myItems.length ? myItems.map(item => {
    const qty = myItemMap[item.id];
    return `<div class="co-item-row">
      <span class="co-item-name">${esc(item.name)}</span>
      ${qty !== null ? `<span class="co-item-qty">×${qty}</span>` : ''}
    </div>`;
  }).join('') : '';

  const simpleHtml = simpleItems.length ? simpleItems.map(it => `
    <div class="co-item-row">
      <span class="co-item-name">${esc(it.name)}</span>
      ${(it.qty || 1) > 1 ? `<span class="co-item-qty">×${it.qty}</span>` : ''}
    </div>`).join('') : '';

  return `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('coins')} Munten</div>
      ${currencyHtml}
    </div>
    ${myItems.length ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('backpack')} Geclaimde voorwerpen</div>
      <div class="co-items-list">${claimedHtml}</div>
    </div>` : ''}
    ${simpleItems.length ? `
    <div class="co-char-section">
      <div class="co-char-section-title">${icon('package')} Eenvoudige items</div>
      <div class="co-items-list">${simpleHtml}</div>
    </div>` : ''}
    ${!myItems.length && !simpleItems.length ? '<p class="co-char-empty">Geen items in knapzak.</p>' : ''}
  `;
};

// ── Spell-accordion lazy-loader voor combat overlay ──
let _coSpellList = null; // cache HP-spells

function _attachCombatSpellAccordionListeners(container) {
  container.querySelectorAll('.co-spell-accordion').forEach(details => {
    details.addEventListener('toggle', async function() {
      if (!this.open) return;
      const body = this.querySelector('.player-spell-accordion-body');
      if (!body || body.dataset.loaded === 'true') return;
      const index  = body.dataset.spellIndex;
      const source = body.dataset.spellSource;
      const stored = body.dataset.spellDesc;
      if (source === 'custom' || index?.startsWith('custom_')) {
        body.innerHTML = stored
          ? `<div class="player-spell-desc">${esc(stored).replace(/\n/g,'<br>')}</div>`
          : '<p class="player-spell-err" style="opacity:.5">Geen beschrijving.</p>';
        body.dataset.loaded = 'true';
        return;
      }
      try {
        let s;
        if (typeof _isHpCampaign === 'function' && _isHpCampaign()) {
          if (!_coSpellList) {
            const r = await fetch('/api/bron/hp-spells');
            const d = await r.json();
            _coSpellList = d.results || [];
          }
          s = _coSpellList.find(sp => sp.index === index) || {};
        } else {
          const r = await fetch(`https://www.dnd5eapi.co/api/spells/${index}`);
          s = await r.json();
        }
        const _md = t => String(t)
          .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>');
        const desc = (s.desc || []).map(_md).join('<br><br>');
        const higher = s.higher_level?.length
          ? `<p class="player-spell-higher"><strong>Op hogere niveaus:</strong> ${s.higher_level.join(' ')}</p>` : '';
        const metaParts = [
          s.casting_time ? `Casting Time: ${s.casting_time}` : '',
          s.range        ? `Range: ${s.range}` : '',
          s.components?.length ? `Components: ${s.components.join(', ')}` : '',
          s.duration     ? `Duration: ${s.duration}` : '',
          s.concentration ? 'Concentration' : '',
        ].filter(Boolean);
        body.innerHTML = `
          ${metaParts.length ? `<div class="player-spell-meta2">${metaParts.join(' · ')}</div>` : ''}
          <div class="player-spell-desc">${desc}</div>
          ${higher}`;
        body.dataset.loaded = 'true';
      } catch {
        body.innerHTML = '<p class="player-spell-err">Beschrijving kon niet worden geladen.</p>';
      }
    });
  });
};

// ── Kenmerk-accordion lazy-loader voor combat overlay ──
function _attachCombatTraitAccordionListeners(container) {
  container.querySelectorAll('.co-trait-accordion').forEach(details => {
    details.addEventListener('toggle', async function() {
      if (!this.open) return;
      const body = this.querySelector('.player-spell-accordion-body');
      if (!body || body.dataset.loaded === 'true') return;
      const source = body.dataset.traitSource;
      const stored = body.dataset.traitDesc;
      // Wat de speler zelf schreef is van hem; de rest komt uit het heldenboek.
      // Dit haalde zijn tekst live bij dnd5eapi.co — een externe host midden in
      // een sessie, en de editie van 2014. Precies wat aan de spelerskant al
      // weggehaald was; hier bleef het staan, dus de DM las iets anders dan
      // zijn speler.
      if (source === 'custom') {
        body.innerHTML = stored
          ? `<div class="player-spell-desc">${esc(stored).replace(/\n/g,'<br>')}</div>`
          : '<p class="player-spell-err" style="opacity:.5">Geen beschrijving.</p>';
        body.dataset.loaded = 'true';
        return;
      }
      const naam = this.querySelector('.player-pinned-spell-name')?.textContent?.trim() || '';
      const meta = this.querySelector('.player-pinned-spell-meta')?.textContent?.trim() || '';
      let tekst = stored;
      try { tekst = (await window._heldenboekTekst?.(naam, meta)) || stored; } catch { /* dan het oude */ }
      if (!body.isConnected) return;
      body.innerHTML = `
        ${meta ? `<div class="player-spell-meta2">${esc(meta)}</div>` : ''}
        <div class="player-spell-desc">${tekst ? window.app.mdToHtml(tekst) : '<em>Geen beschrijving beschikbaar.</em>'}</div>`;
      body.dataset.loaded = 'true';
    });
  });
};

window._coCombatToggleSlot = async (lvl, idx, charId) => {
  const current = await api.getPlayerSpellSlots(charId).catch(() => ({}));
  const slot    = current[lvl] || { max: 0, used: 0 };
  const newUsed = idx < slot.used ? slot.used - 1 : slot.used + 1;
  current[lvl]  = { ...slot, used: Math.max(0, Math.min(newUsed, slot.max)) };
  await api.setPlayerSpellSlots(charId, current).catch(() => {});
  // Ververs spreuken-panel in overlay
  await _loadCombatCharTab('spreuken');
  // Ververs ook het karakter-tabblad als dat open is
  window._reRenderKarakter?.();
};

async function _populateDmEmoteBar(combat) {
  const bar = document.getElementById('co-dm-emote-bar');
  if (!bar) return;

  const current = combat.combatants?.[combat.currentTurn];
  if (!current || current.type !== 'player' || !current.entityId) {
    bar.innerHTML = '';
    return;
  }

  let sounds = { emotes: {} };
  try {
    const r = await fetch('/api/sounds');
    if (r.ok) sounds = await r.json();
  } catch { return; }

  const data     = sounds.emotes?.[current.entityId];
  const library  = data?.library  || [];
  const selected = data?.selected || [];
  const active   = selected
    .map((eid, idx) => ({ index: idx, item: library.find(e => e.id === eid) }))
    .filter(e => e.item?.label && e.item?.fileId);

  if (!active.length) { bar.innerHTML = ''; return; }

  bar.innerHTML = `
    <div class="co-emote-bar-inner">
      <span class="co-emote-bar-label">${esc(current.name)}</span>
      ${active.map(e => {
        const icon  = e.item.icon  || '';
        const label = e.item.label || '';
        return `<button class="co-emote-btn" onclick="window._geluidBestand?.('${escArg(e.item.fileId)}')" title="${esc(label)}">
          ${icon ? `<span class="co-emote-icon">${esc(icon)}</span>` : ''}
          ${label ? `<span class="co-emote-text">${esc(label)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;
};

async function _populateEmoteBar(combat) {
  const bar = document.getElementById('co-emote-bar');
  if (!bar) return;

  const myCharId = window.app?.state?.characterId;
  const myName   = window.app?.state?.playerName;
  if (!myCharId && !myName) return;

  const currentC = combat.combatants?.[combat.currentTurn];
  const isMyTurn = currentC &&
    (myCharId ? currentC.entityId === myCharId : currentC.name === myName);

  if (!isMyTurn) { bar.innerHTML = ''; return; }

  let sounds = { emotes: {} };
  try {
    const r = await fetch('/api/sounds');
    if (r.ok) sounds = await r.json();
  } catch { return; }

  // Nieuw model: { library, selected }
  const emoteData    = sounds.emotes?.[myCharId];
  const emoteLibrary = emoteData?.library || [];
  const emoteSelected = emoteData?.selected || [];
  const active = emoteSelected
    .map((eid, idx) => ({ index: idx, item: emoteLibrary.find(e => e.id === eid) }))
    .filter(e => e.item?.label);

  if (!active.length) { bar.innerHTML = ''; return; }

  bar.innerHTML = `
    <div class="co-emote-bar-inner">
      <span class="co-emote-bar-label">Jouw beurt</span>
      ${active.map(e => {
        const icon  = e.item.icon  || '';
        const label = e.item.label || '';
        return `<button class="co-emote-btn" onclick="window._coEmote(${e.index})" title="${esc(label)}">
          ${icon ? `<span class="co-emote-icon">${esc(icon)}</span>` : ''}
          ${label ? `<span class="co-emote-text">${esc(label)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;

  window._coEmote = (index) => {
    if (window._socket && myCharId) {
      window._socket.emit('sound:emote', { entityId: myCharId, index });
    }
  };
};

// ── Berichten ─────────────────────────────────────────────────────────────────

let _berichtenSpelers = [];
let _berichtenNPCs    = [];
let _berichtenData    = {};   // { characterId: [{ id, tekst|brief-velden, timestamp, gelezen }] }
let _sjablonen        = [];
// ── Mediabibliotheek ────────────────────────────────────────────────────────
let _mediaFiles   = [];      // [{ id, naam, type, mime, grootte, breedte, hoogte, geupload, gebruik }]
let _mediaQuery   = '';
let _mediaType    = 'alle';  // 'alle' | 'afbeelding' | 'audio'
let _mediaWezen   = false;   // alleen ongebruikte tonen
let _mediaSort    = 'nieuw'; // 'nieuw' | 'naam'
let _mediaSel     = new Set();

function _mediaFmtGrootte(b) {
  if (!b && b !== 0) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} kB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function _mediaFmtDatum(iso) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return ''; }
}

function _mediaFiltered() {
  const q = _mediaQuery.trim().toLowerCase();
  let lijst = _mediaFiles.filter(f => {
    if (_mediaType !== 'alle' && f.type !== _mediaType) return false;
    if (_mediaWezen && (f.gebruik || []).length > 0) return false;
    if (q && !((f.naam || '').toLowerCase().includes(q) || (f.origineleNaam || '').toLowerCase().includes(q))) return false;
    return true;
  });
  lijst.sort((a, b) => _mediaSort === 'naam'
    ? (a.naam || '').localeCompare(b.naam || '', 'nl')
    : (b.geupload || '').localeCompare(a.geupload || ''));
  return lijst;
}

async function _renderMedia() {
  const el = _tabEl('media');
  if (!el) return;
  el.innerHTML = _dmLoading();
  try {
    const res = await api.listMedia();
    _mediaFiles = res.files || [];
  } catch (err) {
    el.innerHTML = _dmTabHead({ icon: 'image', title: 'Mediabibliotheek' }) + _dmLoading(`Fout: ${esc(err.message)}`);
    return;
  }
  // Selectie opschonen: verwijderde bestanden uit de set halen
  const bestaande = new Set(_mediaFiles.map(f => f.id));
  for (const id of [..._mediaSel]) if (!bestaande.has(id)) _mediaSel.delete(id);
  _paintMedia();
}

function _paintMedia() {
  const el = _tabEl('media');
  if (!el) return;

  const wezenCnt = _mediaFiles.filter(f => (f.gebruik || []).length === 0).length;
  const sub = `${_mediaFiles.length} bestand${_mediaFiles.length === 1 ? '' : 'en'} · ${wezenCnt} ongebruikt`;

  el.innerHTML = `
    ${_dmTabHead({ icon: 'image', title: 'Mediabibliotheek', sub, actions:
      `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.mediaCleanupNames()" title="Stel nette namen voor bij bestanden die maar één keer gebruikt worden">${icon('pencil')} Namen opschonen</button>${helpBtn('dm_media')}` })}
    <div class="dm-feature-section">
      <div class="media-toolbar">
        <div class="media-search">
          ${icon('search')}
          <input type="text" class="dm-input dm-input-sm" placeholder="Zoek op naam…"
            value="${esc(_mediaQuery)}" oninput="window.dmPanel.mediaSearch(this.value)">
        </div>
        <div class="media-filter-group">
          <button class="dm-btn dm-btn-sm${_mediaType==='alle'?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaSetType('alle')">Alle</button>
          <button class="dm-btn dm-btn-sm${_mediaType==='afbeelding'?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaSetType('afbeelding')" title="Afbeeldingen">${icon('image')}</button>
          <button class="dm-btn dm-btn-sm${_mediaType==='audio'?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaSetType('audio')" title="Audio">${icon('volume-2')}</button>
          <button class="dm-btn dm-btn-sm${_mediaType==='video'?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaSetType('video')" title="Video">${icon('play')}</button>
          <button class="dm-btn dm-btn-sm${_mediaType==='pdf'?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaSetType('pdf')" title="PDF's">${icon('scroll-text')}</button>
        </div>
        <button class="dm-btn dm-btn-sm${_mediaWezen?' dm-btn-primary':' dm-btn-ghost'}" onclick="window.dmPanel.mediaToggleWezen()" title="Alleen ongebruikte bestanden">${icon('eye-off')} Wezen</button>
        <select class="dm-select dm-input-sm media-sort" onchange="window.dmPanel.mediaSetSort(this.value)">
          <option value="nieuw"${_mediaSort==='nieuw'?' selected':''}>Nieuwste eerst</option>
          <option value="naam"${_mediaSort==='naam'?' selected':''}>Op naam</option>
        </select>
      </div>

      <div id="dm-media-results">${_mediaResultsHtml()}</div>
    </div>`;
}

// Alleen het resultatenblok (bulkbar + grid). Losgetrokken zodat zoeken enkel dít
// hoeft te verversen — anders wordt bij elke toetsaanslag het hele tabblad (incl. het
// zoekveld) herbouwd en verlies je de focus (voelde als "eruit gegooid").
function _mediaResultsHtml() {
  const lijst = _mediaFiltered();
  const selWezen = [..._mediaSel].filter(id => {
    const f = _mediaFiles.find(x => x.id === id);
    return f && (f.gebruik || []).length === 0;
  });
  return `
    ${selWezen.length ? `
      <div class="media-bulkbar">
        <span>${selWezen.length} ongebruikt geselecteerd</span>
        <button class="dm-btn dm-btn-sm dm-btn-danger" onclick="window.dmPanel.mediaDeleteSelected()">${icon('trash')} Verwijder geselecteerde wezen</button>
      </div>` : ''}
    ${lijst.length ? `<div class="media-grid">${lijst.map(_mediaCard).join('')}</div>`
      : `<div class="dm-hint" style="text-align:center;padding:32px 0">${_mediaFiles.length ? 'Geen bestanden voor dit filter.' : 'Nog geen media geüpload.'}</div>`}`;
}
function _paintMediaResults() {
  const wrap = document.getElementById('dm-media-results');
  if (wrap) wrap.innerHTML = _mediaResultsHtml();
}

function _mediaCard(f) {
  const gebruik   = f.gebruik || [];
  const isWees    = gebruik.length === 0;
  const sel       = _mediaSel.has(f.id);
  const afm       = (f.breedte && f.hoogte) ? `${f.breedte}×${f.hoogte}` : '';
  const meta      = [afm, _mediaFmtGrootte(f.grootte), _mediaFmtDatum(f.geupload)].filter(Boolean).join(' · ');
  // Een label is een string of `{ tekst, soort, id }` — dat laatste bij een
  // kaartje, en daar maken we een knop van.
  const _lab = (l) => (typeof l === 'string' ? { tekst: l } : (l || { tekst: '?' }));
  const gebruikTitel = gebruik.map(l => _lab(l).tekst).join('\n');

  let preview;
  if (f.type === 'audio') {
    preview = `<div class="media-card-audio">
         ${icon('volume-2', { cls: 'icon-lg' })}
         <button class="dm-btn dm-btn-icon dm-btn-sm media-play" onclick="window.dmPanel.mediaPlay('${escArg(f.id)}', this)" title="Afspelen">${icon('play')}</button>
       </div>`;
  } else if (f.type === 'video') {
    preview = `<div class="media-card-video">
         <video src="${api.fileUrl(f.id)}" preload="metadata" muted playsinline
           onmouseover="this.play().catch(()=>{})" onmouseout="this.pause()"></video>
         <div class="media-card-video-badge">${icon('play')}</div>
       </div>`;
  } else if (f.type === 'pdf') {
    preview = `<div class="media-card-doc" onclick="window.open('${escArg(api.fileUrl(f.id))}','_blank')" title="PDF openen">
         ${icon('scroll-text', { cls: 'icon-lg' })}
         <span class="media-card-doc-ext">PDF</span>
       </div>`;
  } else {
    preview = `<div class="media-card-img" onclick="window.app.openLightbox('${escArg(api.fileUrl(f.id))}','${escArg(f.naam)}')">
         <img src="${api.thumbUrl(f.id)}" loading="lazy" alt="${esc(f.naam)}"
              onerror="this.closest('.media-card-img').classList.add('media-card-img--broken')">
       </div>`;
  }

  return `
    <div class="media-card${isWees ? ' media-card--wees' : ''}${sel ? ' media-card--sel' : ''}" data-id="${esc(f.id)}">
      ${isWees ? `<label class="media-card-check" title="Selecteer voor bulk-verwijdering">
        <input type="checkbox" ${sel ? 'checked' : ''} onchange="window.dmPanel.mediaToggleSel('${escArg(f.id)}')"></label>` : ''}
      ${preview}
      <div class="media-card-body">
        <div class="media-card-naam" title="${esc(f.naam)} — klik om te hernoemen" onclick="window.dmPanel.mediaRename('${escArg(f.id)}')">
          <span class="media-card-naam-text">${esc(f.naam)}</span>${icon('pencil', { cls: 'media-naam-pen' })}
        </div>
        <div class="media-card-meta">${esc(meta)}</div>
        ${isWees
          ? `<div class="media-card-wees-badge">${icon('eye-off')} Ongebruikt</div>`
          : `<div class="media-card-gebruik" title="${esc(gebruikTitel)}">
               ${gebruik.slice(0, 2).map(l => {
                 const g = _lab(l);
                 return g.id
                   ? `<button class="media-gebruik-chip" onclick="window._openDetail('${escArg(g.soort)}','${escArg(g.id)}')"
                        title="Dit kaartje openen">${icon('arrow-up-right')} ${esc(g.tekst)}</button>`
                   : `<span class="media-gebruik-chip media-gebruik-chip--stil">${esc(g.tekst)}</span>`;
               }).join('')}
               ${gebruik.length > 2
                 ? `<button class="media-gebruik-chip media-gebruik-meer" onclick="window.dmPanel.mediaGebruik('${escArg(f.id)}')"
                      title="Alle plekken tonen">+${gebruik.length - 2} meer</button>`
                 : ''}
             </div>`}
      </div>
      <button class="dm-btn dm-btn-icon dm-btn-sm dm-btn-danger media-card-del"
        onclick="window.dmPanel.mediaDelete('${escArg(f.id)}')" title="Verwijderen">${icon('trash')}</button>
    </div>`;
}

// Audio-afspelen: één tegelijk.
let _mediaAudioEl = null;
let _mediaPlayingId = null;
// Zet alle play-knoppen terug op het play-icoon (geen pause-icoon in de sprite → 'square' = stop).
function _mediaResetPlayBtns() {
  document.querySelectorAll('.media-play').forEach(b => { b.innerHTML = icon('play'); b.title = 'Afspelen'; });
}
function _mediaPlay(id, btn) {
  try {
    // Klik op het bestand dat al speelt → pauzeren/stoppen.
    if (_mediaPlayingId === id && _mediaAudioEl && !_mediaAudioEl.paused) {
      _mediaAudioEl.pause();
      _mediaPlayingId = null;
      _mediaResetPlayBtns();
      return;
    }
    // Ander bestand → huidige stoppen, alle knoppen resetten, nieuwe starten.
    if (_mediaAudioEl) { _mediaAudioEl.pause(); _mediaAudioEl = null; }
    _mediaResetPlayBtns();
    _mediaAudioEl = new Audio(api.fileUrl(id));
    _mediaPlayingId = id;
    _mediaAudioEl.addEventListener('ended', () => { _mediaPlayingId = null; _mediaResetPlayBtns(); });
    _mediaAudioEl.play().catch(() => {});
    if (btn) { btn.innerHTML = icon('square'); btn.title = 'Pauzeren'; }
  } catch {}
}

let _mediaSearchT = null;
function _mediaSearch(v)      { _mediaQuery = v; clearTimeout(_mediaSearchT); _mediaSearchT = setTimeout(_paintMediaResults, 120); }
function _mediaSetType(t)     { _mediaType = t; _paintMedia(); }
function _mediaToggleWezen()  { _mediaWezen = !_mediaWezen; _paintMedia(); }
function _mediaSetSort(s)     { _mediaSort = s; _paintMedia(); }
function _mediaToggleSel(id)  { if (_mediaSel.has(id)) _mediaSel.delete(id); else _mediaSel.add(id); _paintMedia(); }

async function _mediaRename(id) {
  const f = _mediaFiles.find(x => x.id === id);
  if (!f) return;
  const naam = prompt('Nieuwe weergavenaam (tip: [naam]-[categorie], bijv. gareth-personages):', f.naam || '');
  if (naam == null) return;
  const trimmed = naam.trim();
  if (!trimmed || trimmed === f.naam) return;
  try {
    await api.renameMedia(id, trimmed);
    f.naam = trimmed;
    _paintMedia();
  } catch (err) {
    alert('Hernoemen mislukt: ' + err.message);
  }
}

async function _mediaDelete(id) {
  const f = _mediaFiles.find(x => x.id === id);
  if (!f) return;
  const gebruik = f.gebruik || [];
  if (gebruik.length > 0) {
    const lijst = gebruik.map(g => '• ' + g).join('\n');
    if (!confirm(`"${f.naam}" is nog in gebruik door:\n\n${lijst}\n\nTóch verwijderen? De verwijzingen blijven achter als kapotte links.`)) return;
    try { await api.deleteMedia(id, true); } catch (err) { alert('Verwijderen mislukt: ' + err.message); return; }
  } else {
    if (!confirm(`"${f.naam}" verwijderen? Dit bestand wordt nergens gebruikt.`)) return;
    try { await api.deleteMedia(id, false); } catch (err) { alert('Verwijderen mislukt: ' + err.message); return; }
  }
  _mediaFiles = _mediaFiles.filter(x => x.id !== id);
  _mediaSel.delete(id);
  _paintMedia();
}

async function _mediaDeleteSelected() {
  const ids = [..._mediaSel].filter(id => {
    const f = _mediaFiles.find(x => x.id === id);
    return f && (f.gebruik || []).length === 0;
  });
  if (!ids.length) return;
  if (!confirm(`${ids.length} ongebruikt bestand${ids.length === 1 ? '' : 'en'} verwijderen?`)) return;
  for (const id of ids) {
    try { await api.deleteMedia(id, false); _mediaFiles = _mediaFiles.filter(x => x.id !== id); _mediaSel.delete(id); }
    catch { /* in gebruik geraakt sinds laatste scan — sla over */ }
  }
  _paintMedia();
}

// ── Namen opschonen ─────────────────────────────────────────────────────────
// Voor bestanden die precies één keer gebruikt worden, stelt het gebruikslabel
// (bv. "Dungeon: Oostermagazijn") een nette naam voor: "Oostermagazijn - dungeon".
// Hernoemen is veilig (ID≠naam); meervoudig-gebruikte en wees-bestanden blijven
// met rust.
function _mediaProposeName(f) {
  if ((f.gebruik || []).length !== 1) return null;
  const m = String(f.gebruik[0]).match(/^([^:]+):\s*(.+)$/);
  if (!m) return null;
  const type = m[1].trim().toLowerCase();
  const rest = m[2].trim();
  // Suffix-vorm "Naam · startscherm-video" → "Naam - startscherm-video"
  const suf = rest.match(/^(.*?)\s*·\s*(.+)$/);
  const naam = suf ? `${suf[1].trim()} - ${suf[2].trim()}` : `${rest} - ${type}`;
  return naam.slice(0, 200);
}

function _mediaCleanupNames() {
  const voorstellen = _mediaFiles
    .map(f => ({ f, naam: _mediaProposeName(f) }))
    .filter(x => x.naam && x.naam !== x.f.naam);

  if (!voorstellen.length) {
    alert('Geen voorstellen: alle één-keer-gebruikte bestanden hebben al een passende naam.');
    return;
  }

  const rows = voorstellen.map(({ f, naam }) => `
    <label class="media-rename-row">
      <input type="checkbox" class="media-rename-check" data-id="${esc(f.id)}" data-naam="${esc(naam)}" checked>
      <span class="media-rename-old" title="${esc(f.naam)}">${esc(f.naam)}</span>
      ${icon('chevron-right', { cls: 'media-rename-arrow' })}
      <span class="media-rename-new">${esc(naam)}</span>
      <span class="media-rename-use">${esc(f.gebruik[0])}</span>
    </label>`).join('');

  window.app.openModal(
    `${icon('pencil')} Namen opschonen`,
    `${voorstellen.length} bestand${voorstellen.length === 1 ? '' : 'en'} met één gebruiker — controleer en pas toe`,
    `<div class="media-rename-modal">
       <div class="media-rename-toolbar">
         <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.mediaRenameToggleAll(true)">Alles aan</button>
         <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.mediaRenameToggleAll(false)">Alles uit</button>
       </div>
       <div class="media-rename-list">${rows}</div>
       <div id="media-rename-status" class="dm-hint" style="min-height:18px"></div>
       <div class="media-rename-actions">
         <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.mediaRenameApply()">${icon('save')} Pas geselecteerde namen toe</button>
         <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
       </div>
     </div>`
  );
}

function _mediaRenameToggleAll(on) {
  document.querySelectorAll('.media-rename-check').forEach(c => { c.checked = on; });
}

async function _mediaRenameApply() {
  const checks = [...document.querySelectorAll('.media-rename-check:checked')];
  if (!checks.length) { window.app.closeModal(); return; }
  const status = document.getElementById('media-rename-status');
  let done = 0, fail = 0;
  for (const c of checks) {
    const id = c.dataset.id, naam = c.dataset.naam;
    try {
      await api.renameMedia(id, naam);
      const f = _mediaFiles.find(x => x.id === id);
      if (f) f.naam = naam;
      done++;
    } catch { fail++; }
    if (status) status.textContent = `Bezig… ${done + fail}/${checks.length}`;
  }
  window.app.closeModal();
  _paintMedia();
  _showToast(`${done} ${done === 1 ? 'naam' : 'namen'} opgeschoond${fail ? ` (${fail} mislukt)` : ''}.`);
}

let _sjabloonMode     = false;
const _BERICHTEN_PAGINA = 10;            // berichten per "pagina" in de geschiedenis
let _berichtenOpenPid   = new Set();     // welke speler-groepen zijn uitgeklapt
const _berichtenOpenGroep = new Set();   // welke party's staan open in de geschiedenis
let _berichtenLimiet    = {};            // characterId → aantal getoonde berichten

// ── Verzoeken: wat er op de DM wacht ────────────────────────────────────────
// Een spreukverzoek zag je alleen in de spreukenbibliotheek, een claim op een
// voorwerp alleen als balk boven het Voorwerpen-tabblad. Twee plekken die je
// moet langslopen om te weten of er iets ligt. Hier staan ze samen.
// ── Hoeveel wacht er op de DM? ───────────────────────────────────────────────
// De Vragen-tab bestond al, maar zweeg: je ontdekte een openstaand verzoek pas
// door hem te openen. Een speler die om een spreuk vraagt of een dossier
// bestelt wacht dan tot iemand toevallig kijkt. Deze teller zet het aantal als
// penning op de tabknop, en wordt bijgewerkt bij het openen van de
// Meesterkamer, na elke afhandeling, en op de socket-events die erbij horen.
// Wat er per soort wacht. Eén plek, zodat de penning, het tabblad en Vanavond hetzelfde getal noemen.
async function _verzoekenTelling() {
  const n = (belofte, tel) => belofte.then(tel).catch(() => 0);
  const v = (pad) => n(api.get(pad), r => (r.verzoeken || []).length);
  const bezit = api.getItemOwnership().then(r => (r.requests || []).filter(x => x.status === 'pending')).catch(() => []);
  const soorten = [
    ['Nieuw personage', 'user',           n(api.conceptenOpen(), r => (r.concepten || []).length)],
    ['Spreuken',        'sparkles',       n(api.getSpellRequests(), r => (r.requests || []).length)],
    ['Multiclass',      'user',           v('/multiclass-verzoeken')],
    ['Voorwerpen',      'package',        bezit.then(l => l.filter(x => x.type !== 'verkoop').length)],
    ['Beurs',           'coins',          v('/beurs-verzoeken')],
    ['Verkopen',        'coins',          bezit.then(l => l.filter(x => x.type === 'verkoop').length)],
    ['Lenen',           'coins',          v('/woekeraar/verzoeken')],
    ['Onderpand',       'lock',           v('/onderpand/verzoeken')],
    ['Onderzoek',       'search',         v('/gock/verzoeken')],
    ['Praatjes',        'venetian-mask',  n(api.gockGeruchten(), d => (d.geruchten || []).length)],
    ['Strijdperk',      'crossed-swords', n(api.getTweespalt(), d => (d.arenaSignups || []).filter(x => x.status === 'aangemeld').length)],
  ];
  return (await Promise.all(soorten.map(async ([label, icoon, b]) => ({ label, icoon, n: await b })))).filter(x => x.n);
}
async function _verzoekenTeller() {
  const knop = document.querySelector('.dm-tab-btn[data-tab="verzoeken"]');
  if (!knop) return 0;
  const n = (await _verzoekenTelling()).reduce((t, x) => t + x.n, 0);
  window._vanavondVers?.();

  let penning = knop.querySelector('.dm-tab-penning');
  if (!n) { penning?.remove(); return 0; }
  if (!penning) {
    penning = document.createElement('span');
    penning.className = 'dm-tab-penning';
    knop.appendChild(penning);
  }
  penning.textContent = n > 9 ? '9+' : String(n);
  penning.title = `${n} ${n === 1 ? 'verzoek wacht' : 'verzoeken wachten'} op jou`;
  return n;
}
window._verzoekenTeller = _verzoekenTeller;

// ── Gunnen ─────────────────────────────────────────────────────────────────
// Wat de DM aan een speler geeft of oplegt, stond op drie onvindbare plekken:
// inspiratie achter een rechtermuisklik op een portretje in de partybalk,
// level omhoog onderaan de Rust-tab (rust is iets wat de party dóét; gunnen is
// iets wat jij doet), en uitputting had helemaal geen knop.
//
// Het staat hier omdat het de andere kant van dezelfde tafel is: hiernaast
// vraagt een speler iets, hier geef je iets uit jezelf.
function _gunnenHtml(spelers, badges) {
  const gid = window._activeGroupId;
  const party = (spelers || [])
    .filter(e => e.subtype === 'speler' && (!gid || !e.data?.groep || e.data.groep === gid))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'));
  if (!party.length) return '';

  return `
    <div class="dm-gunnen">${party.map(e => _gunnenRijHtml(e, badges[e.id] || [])).join('')}</div>`;
}

// Eén rij. Apart, zodat een klik alleen zijn eigen regel opnieuw tekent: het
// hele tabblad hertekenen liet de pagina zichtbaar knipperen bij elke knop.
function _gunnenRijHtml(e, mijn) {
  const heeft = (soort) => (mijn || []).find(b => b.soort === soort);
  const insp = heeft('inspiratie');
  const lvl  = heeft('levelup');
  const moe  = heeft('exhaustion');
  const niveau = moe ? (moe.getal || 1) : 0;
  return `
    <div class="dm-gunnen-rij" data-char="${esc(e.id)}">
      <span class="dm-gunnen-naam">${esc(e.name)}</span>
      <div class="dm-gunnen-knoppen">
        <button class="dm-gunnen-knop${insp ? ' is-aan' : ''}"
          onclick="window._gunInspiratie('${escArg(e.id)}', ${insp ? 'false' : 'true'})"
          title="${insp ? 'Heeft inspiratie — klik om weg te halen' : 'Geef inspiratie'}">${icon('sparkles')} Inspiration</button>
        <button class="dm-gunnen-knop${lvl ? ' is-aan' : ''}"
          onclick="window._gunLevel('${escArg(e.id)}', ${lvl ? 0 : 1})"
          title="${lvl ? 'Staat klaar — klik om in te trekken' : 'Zet een level omhoog klaar'}">${icon('star')} Level${lvl?.getal > 1 ? ` ×${lvl.getal}` : ''}</button>
        <!-- Uitputting is geen knop maar een teller: hij had alleen een
             zandlopertje met een cijfer, en dan is niet te zien wat het is of
             wat − en + doen. Nu staat het woord erbij, en het getal wordt pas
             rood zodra er werkelijk iets op staat. -->
        <span class="dm-gunnen-moe${niveau ? ' is-aan' : ''}">
          <span class="dm-gunnen-moe-lbl">${icon('hourglass')} Exhaustion</span>
          <button class="dm-gunnen-stap" onclick="window._gunMoe('${escArg(e.id)}', ${Math.max(0, niveau - 1)})"
            title="Een trede minder"${niveau ? '' : ' disabled'}>−</button>
          <span class="dm-gunnen-moe-n">${niveau}</span>
          <button class="dm-gunnen-stap" onclick="window._gunMoe('${escArg(e.id)}', ${Math.min(6, niveau + 1)})"
            title="Een trede meer"${niveau >= 6 ? ' disabled' : ''}>+</button>
        </span>
      </div>
    </div>`;
}

// Na een klik alleen deze regel opnieuw. De badges van dit personage haalt hij
// zelf op — dat is één klein verzoek in plaats van het hele tabblad.
async function _gunnenRijVerversen(charId) {
  const rij = document.querySelector(`.dm-gunnen-rij[data-char="${CSS.escape(charId)}"]`);
  if (!rij) return;
  let badges = {};
  try { badges = await api.getBadges(); } catch { return; }
  const naam = rij.querySelector('.dm-gunnen-naam')?.textContent || '';
  rij.outerHTML = _gunnenRijHtml({ id: charId, name: naam }, badges[charId] || []);
}

window._gunInspiratie = async (charId, aan) => {
  try {
    if (aan) await api.giveInspiration(charId); else await api.removeInspiration(charId);
    await _gunnenRijVerversen(charId);
  } catch (e) { alert('Lukt niet: ' + e.message); }
};

window._gunLevel = async (charId, aantal) => {
  try {
    await api.post('/party/level-up-tegoed', { charIds: [charId], aantal });
    await _gunnenRijVerversen(charId);
  } catch (e) { alert('Lukt niet: ' + e.message); }
};

window._gunMoe = async (charId, niveau) => {
  try {
    await api.put(`/characters/${charId}/exhaustion`, { niveau });
    await _gunnenRijVerversen(charId);
  } catch (e) {
    // Uitputting hangt aan het spelersblad; zonder profiel neemt de server hem
    // niet aan. Dat is geen fout van de DM, dus zeg wat eraan schort.
    alert(/onbekend/i.test(e.message || '')
      ? 'Dit personage heeft nog geen spelersblad — vul eerst zijn klasse en level in.'
      : 'Lukt niet: ' + e.message);
  }
};

async function _renderVerzoeken() {
  const el = document.querySelector('.dm-tab-content[data-tab="verzoeken"]');
  if (!el) return;
  el.innerHTML = _dmLoading();

  let spreuken = [], bezit = null, multiclass = [], dossiers = [], spelers = [], badges = {}, tsData = null, gerData = null,
      leningen = [], onderpand = [], concepten = [], beurs = [];
  try {
    [spreuken, bezit, multiclass, dossiers, spelers, badges, tsData, gerData, leningen, onderpand, concepten, beurs] = await Promise.all([
      api.getSpellRequests().then(r => r.requests || []).catch(() => []),
      api.getItemOwnership().catch(() => null),
      api.get('/multiclass-verzoeken').then(r => r.verzoeken || []).catch(() => []),
      api.get('/gock/verzoeken').then(r => r.verzoeken || []).catch(() => []),
      api.listEntities('personages').catch(() => []),
      api.getBadges().catch(() => ({})),
      api.getTweespalt().catch(() => null),
      api.gockGeruchten().catch(() => null),
      api.get('/woekeraar/verzoeken').then(r => r.verzoeken || []).catch(() => []),
      api.get('/onderpand/verzoeken').then(r => r.verzoeken || []).catch(() => []),
      api.conceptenOpen().then(r => r.concepten || []).catch(() => []),
      api.get('/beurs-verzoeken').then(r => r.verzoeken || []).catch(() => []),
    ]);
  } catch { /* hieronder vangen we het lege geval af */ }
  const _open = (bezit?.requests || []).filter(r => r.status === 'pending');
  const voorwerpen = _open.filter(r => r.type !== 'verkoop');
  const verkopen   = _open.filter(r => r.type === 'verkoop');

  const rij = (inhoud, acties) => `
    <div class="dm-verzoek-rij">
      <span class="dm-verzoek-tekst">${inhoud}</span>
      <span class="dm-verzoek-acties">${acties}</span>
    </div>`;

  const spreukHtml = spreuken.map(r => rij(
    `<strong>${esc(r.requesterName || 'Een speler')}</strong> wil <em>${esc(r.spellName)}</em> in zijn boek`
    // De voorrekening stond al op het verzoek: dezelfde regel als in de
    // bibliotheek, berekend op het moment van vragen.
    + (r.context ? `<span class="dm-verzoek-context">${esc(r.context)}</span>` : ''),
    `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekSpreuk('${escArg(r.id)}', true)">${icon('check')} Goedkeuren</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekSpreuk('${escArg(r.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  const itemHtml = voorwerpen.map(r => rij(
    `<strong>${esc(r.requesterName)}</strong> wil <em>${esc(r.itemName)}</em> `
    + (r.type === 'trade' ? `ruilen met ${esc(r.targetName || '?')}` : 'claimen'),
    `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekItem('${escArg(r.id)}', true)">${icon('check')} Goedkeuren</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekItem('${escArg(r.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  // Een inschrijving voor het strijdperk wacht net zo goed op jou als een
  // spreukverzoek: de speler heeft zich gemeld en zijn inleg is al afgeschreven.
  // Hij stond alleen in het gokhuis-tabblad, dus je moest er langslopen om te
  // zien of er iemand in het zand stond.
  // Een geplant praatje is een verhaalstap, geen aankoop: jij tekent af, en je
  // mag de tekst overtypen — aan tafel is er misschien iets anders afgesproken
  // dan wat de speler intikte.
  const geruchten = (gerData?.geruchten) || [];
  const geruchtHtml = geruchten.map(v => rij(
    `<strong>${esc(v.doorNaam)}</strong> wil dit laten rondgaan over <em>${esc(v.entityNaam)}</em>`
    + `<textarea class="dm-input dm-verzoek-gerucht" id="ger-${esc(v.id)}" rows="2">${esc(v.tekst)}</textarea>`,
    `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._geruchtBesluit('${escArg(v.id)}', true)" title="Laat het rondgaan">${icon('venetian-mask')} Rondlaten gaan</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._geruchtBesluit('${escArg(v.id)}', false)" title="Weigeren — het geld gaat terug">${icon('x')} Weigeren</button>`
  )).join('');

  const arenaInschrijvingen = ((tsData?.arenaSignups) || []).filter(s => s.status === 'aangemeld');
  const arenaHtml = arenaInschrijvingen.map(s => rij(
    `<strong>${esc(s.doorNaam || 'Een speler')}</strong> meldt zich voor <em>${esc(s.boutNaam)}</em>`
    + (s.tegenstander ? ` tegen ${esc(s.tegenstander)}` : '')
    + `<span class="dm-verzoek-context">Prijs bij winst: ${esc(s.prijs || '—')}${s.inzet ? ` · inleg betaald: ${esc(s.inzet)}` : ''}</span>`,
    `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._tsArenaUitslag('${escArg(s.id)}','overwinning')" title="Overwinning — betaal prijzengeld uit">${icon('coins')} Overwinning</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._tsArenaUitslag('${escArg(s.id)}','nederlaag')" title="Nederlaag">${icon('x')} Nederlaag</button>`
  )).join('');

  // Een speler biedt iets aan een winkel aan. Het bedrag is het percentage uit
  // de winkelinstelling — een uitgangsbod. Is er aan tafel om gepingeld, dan
  // typt de DM hier het afgesproken bedrag; dát wordt uitbetaald.
  const verkoopHtml = verkopen.map(r => rij(
    `<strong>${esc(r.requesterName)}</strong> biedt <em>${esc(r.itemName)}</em>`
    + (r.aantal > 1 ? ` (${r.aantal}\u00d7)` : '')
    + ` aan${r.targetName ? ` bij ${esc(r.targetName)}` : ''}`
    + `<span class="dm-verzoek-context">Bod van de winkel: ${esc(_bedragTekst(_clNaarMunten(r.bedragCl || 0)))}</span>`,
    `<input id="dm-verk-${esc(r.id)}" class="dm-input dm-input-sm dm-verzoek-bedrag"
       value="${esc(_bedragTekst(_clNaarMunten(r.bedragCl || 0)))}" inputmode="decimal"
       title="Het bedrag dat hij krijgt \u2014 pas het aan als jullie iets anders afspraken">
     <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekVerkoop('${escArg(r.id)}', true)">${icon('check')} Uitbetalen</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekVerkoop('${escArg(r.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  // Een speler met een eigen beurs zegt wat eraf of erbij moet; jij tekent af, en het
  // bedrag mag je overtypen.
  const beursHtml = beurs.map(v => rij(
    `<strong>${esc(v.spelerNaam)}</strong> wil <em>${esc(window.formatCl(Math.abs(v.deltaCl)))}</em> ${v.deltaCl < 0 ? 'betalen' : 'ontvangen'}`
    + (v.waarvoor ? `<span class="dm-verzoek-context">Waarvoor: ${esc(v.waarvoor)}</span>` : '')
    + `<span class="dm-verzoek-context">In de beurs: ${esc(window.formatCl(v.beursCl))}, straks ${esc(window.formatCl(v.beursCl + v.deltaCl))}</span>`,
    `<input id="dm-beurs-${esc(v.id)}" class="dm-input dm-input-sm dm-verzoek-bedrag" value="${esc(_bedragTekst(_clNaarMunten(Math.abs(v.deltaCl))))}" inputmode="decimal"
       title="Pas het aan als jullie iets anders afspraken" aria-label="Bedrag">
     <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekBeurs('${escArg(v.id)}', true)">${icon('check')} Goedkeuren</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekBeurs('${escArg(v.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  // Een onderzoek naar iemand met meer dan één onbekend geheim vult zichzelf
  // niet in: anders bestelt een speler één dossier, krijgt hij één regel en
  // denkt hij dat hij alles weet. De DM vinkt aan wat de detective vindt —
  // niets aanvinken mag ook, dan komt hij terug met een weetje.
  const dossierHtml = dossiers.map(d => `
    <div class="dm-verzoek-rij dm-verzoek-rij--kolom">
      <span class="dm-verzoek-tekst">
        <strong>${esc(d.spelerNaam)}</strong> laat <em>${esc(d.entityNaam)}</em> uitzoeken
        <span class="dm-verzoek-context">Wat vindt de detective? ${d.kandidaten.length} geheimen die deze party nog niet kent.</span>
      </span>
      <div class="dm-gock-keuzes" data-char="${esc(d.characterId)}">
        ${d.kandidaten.map(k => `
          <label class="dm-module-item">
            <input type="checkbox" class="dm-gock-vink" value="${esc(k.id)}">
            <span>${esc(k.tekst)}</span>
          </label>`).join('')}
      </div>
      <span class="dm-verzoek-acties">
        <button class="dm-btn dm-btn-sm dm-btn-primary"
          onclick="window.dmPanel.gockKiezen('${escArg(d.characterId)}')">${icon('check')} Dit vindt hij</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost"
          onclick="window.dmPanel.gockKiezen('${escArg(d.characterId)}', true)">${icon('x')} Niets — alleen een weetje</button>
      </span>
    </div>`).join('');

  const mcHtml = multiclass.map(v => rij(
    `<strong>${esc(v.spelerNaam)}</strong> wil <em>${esc(v.klasse)}</em> erbij`
    + (v.huidig ? ` <span class="dm-verzoek-nu">(nu ${esc(v.huidig)})</span>` : '')
    // De eisen zijn een aantekening, geen oordeel: ze staan erbij zodat je
    // weet wat je goedkeurt, maar ze blokkeren niets.
    + (v.context?.tekst ? `<span class="dm-verzoek-context">${esc(v.context.tekst)}</span>` : ''),
    `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekMulticlass('${escArg(v.id)}', true)">${icon('check')} Goedkeuren</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekMulticlass('${escArg(v.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  // Een leenverzoek: het bedrag staat erbij als veld, want afdingen hoort aan
  // tafel te gebeuren en dan moet het hier ook kunnen.
  const leenHtml = leningen.map(v => rij(
    `<strong>${esc(v.spelerNaam)}</strong> wil <em>${esc(_bedragTekst(_clNaarMunten(v.bedragCl || 0)))}</em> lenen`
    // "Waarvoor" is weg bij de geldschieter: het veranderde niets aan wat je
    // kreeg. Een oudere schuld kan het nog dragen, dan tonen we het; anders
    // staat er niets in plaats van een zin over een veld dat niet meer bestaat.
    + (v.waarvoor ? `<span class="dm-verzoek-context">Waarvoor: ${esc(v.waarvoor)}</span>` : '')
    + `<span class="dm-verzoek-context">${v.rentePerRust}% per nacht, tot ${v.maxFactor}× de hoofdsom</span>`,
    `<input id="dm-leen-${esc(v.id)}" class="dm-input dm-input-sm dm-verzoek-bedrag"
       value="${esc(_bedragTekst(_clNaarMunten(v.bedragCl || 0)))}" inputmode="decimal"
       title="Wat hij werkelijk krijgt — pas het aan als je er iets anders van maakt">
     <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.verzoekLening('${escArg(v.id)}', true)">${icon('check')} Uitlenen</button>
     <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekLening('${escArg(v.id)}', false)">${icon('x')} Weigeren</button>`
  )).join('');

  // Trap 2. De app wijst níéts aan, en hij pakt uit de spullen van de hele
  // party: hij neemt wat voor het grijpen ligt, en dat is zelden van de juiste
  // persoon. Daar zit de scène — zeker als er anoniem gegokt is.
  const onderpandHtml = onderpand.map(v => `
    <div class="dm-verzoek-rij dm-verzoek-rij--kolom">
      <span class="dm-verzoek-tekst">
        <strong>${esc(v.schuldeiser)}</strong> komt iets halen voor de schuld van <em>${esc(v.spelerNaam)}</em>
        <span class="dm-verzoek-context">Er staat ${esc(_bedragTekst(_clNaarMunten(v.openCl || 0)))} open. Kies uit de spullen van de hele party — of laat hem met lege handen gaan.</span>
      </span>
      <select class="dm-input dm-input-sm" id="dm-ond-${esc(v.id)}">
        <option value="">— hij neemt niets mee —</option>
        ${(v.bezit || []).map(b => `<option value="${esc(b.soort)}|${esc(b.id)}|${esc(b.vanId || '')}">${esc(b.naam)} — van ${esc(b.van || '?')}</option>`).join('')}
      </select>
      <label class="dm-form-checkbox" style="margin-top:4px">
        <input type="checkbox" id="dm-ond-anon-${esc(v.id)}">
        <span>Houd geheim wie er geleend heeft</span>
      </label>
      <p class="dm-hint" style="margin:2px 0 0">De brief gaat naar <strong>iedereen</strong> en noemt de naam van de schuldenaar. Wie anoniem gokte heeft iets uit te leggen; vink hierboven aan als je dat nog even wilt bewaren.</p>
      <span class="dm-verzoek-acties">
        <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.onderpandKies('${escArg(v.id)}')">${icon('check')} Zo is het</button>
      </span>
    </div>`).join('');

  // Wat hij verder koos: background, de keuzes van onderweg, zijn spreuken,
  // zijn verhaal en zijn geheimen. De geheimen voluit — die zijn juist voor
  // jou, en je wilt weten wat je gunt.
  const _conceptDetails = (c) => {
    const rij = (k, v) => v ? `<div class="dm-concept-rij"><em>${esc(k)}</em> ${v}</div>` : '';
    const groei = Object.entries(c.groei || {}).map(([sleutel, g]) => {
      const [klasse, lvl] = sleutel.split('|');
      const wat = g.keuze === 'feat' ? esc(g.feat || '—') + (g.plus ? ` (+1 ${esc(g.plus.toUpperCase())})` : '')
        : Object.entries(g.asi || {}).map(([a, n]) => `+${n} ${esc(a.toUpperCase())}`).join(', ') || '—';
      return `${esc(klasse)} ${esc(lvl)}: ${wat}`;
    }).join(' · ');
    const nSpreuken = (c.spreuken || []).length;
    const verhaal = String(c.verhaal || '').trim();
    return `
      <div class="dm-concept-details">
        ${rij('Background', esc(c.background || ''))}
        ${rij('Onderweg', groei)}
        ${rij('Spreuken', nSpreuken ? `${nSpreuken}` : '')}
        ${rij('Verhaal', verhaal ? esc(verhaal.length > 220 ? verhaal.slice(0, 220) + '…' : verhaal) : '')}
        ${(c.geheimen || []).length ? rij('Geheimen', c.geheimen.map(g => `${icon('lock')} ${esc(g.tekst)}`).join('<br>')) : ''}
        ${rij('Media', [c.portret ? 'portret' : '', c.video ? 'filmpje' : '', c.beurt ? 'beurtklank' : '',
          (c.emotes || []).length ? `${c.emotes.length} emote${c.emotes.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(', '))}
      </div>`;
  };

  // Een nieuw personage is het enige verzoek van iemand die nog niet bestaat.
  // Het hele blad staat erbij, want je gunt hier geen regel maar een speler:
  // wat hij koos, wat eruit volgt, en wat de app erover op te merken heeft.
  const conceptHtml = concepten.map(({ concept: c, profiel, nakijk, groepNaam }) => `
    <div class="dm-verzoek-rij dm-verzoek-rij--kolom">
      <span class="dm-verzoek-tekst">
        <strong>${esc(c.naam)}</strong> wil meespelen${groepNaam ? ` bij <em>${esc(groepNaam)}</em>` : ''}
        <span class="dm-verzoek-context">${esc([c.species, c.klasse, c.subclass].filter(Boolean).join(' · '))} · level ${esc(String(c.level || 1))}
          · ${esc(_pmMethodeLabel(c.methode))}</span>
      </span>
      <div class="dm-concept-blad">
        ${['str','dex','con','int','wis','cha'].map(a => `
          <span class="dm-concept-score"><em>${a.toUpperCase()}</em> ${esc(String(profiel[a] ?? 10))}</span>`).join('')}
        <span class="dm-concept-score"><em>HP</em> ${esc(String(profiel._hp ?? ''))}</span>
        <span class="dm-concept-score"><em>AC</em> ${esc(String(profiel.ac ?? ''))}</span>
      </div>
      ${_conceptDetails(c)}
      ${(nakijk?.opmerkingen || []).length
        ? `<p class="dm-hint" style="margin:4px 0 0">${icon('alert-triangle')} ${nakijk.opmerkingen.map(esc).join(' ')}</p>` : ''}
      <span class="dm-verzoek-acties">
        <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.conceptBesluit('${escArg(c.id)}','gunnen')">${icon('check')} Gunnen</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.conceptBesluit('${escArg(c.id)}','terug')">${icon('x')} Terugsturen</button>
      </span>
    </div>`).join('');

  const totaal = spreuken.length + voorwerpen.length + multiclass.length + dossiers.length + leningen.length + onderpand.length + concepten.length + beurs.length
    + verkopen.length + geruchten.length + arenaInschrijvingen.length;
  // Twee secties, want het zijn twee richtingen: bij Gunnen geef jij iets, bij
  // Verzoeken vraagt een speler iets. Ze stonden onder één kop "Verzoeken", en
  // dan lijkt gunnen een soort verzoek.
  el.innerHTML = `
    <div class="dm-subtab-nav">${_subtabNavHtml({
      items: [
        { id: 'gunnen',    label: 'Gunnen',    icoon: 'hand' },
        // Een penning, geen getal tussen haakjes: dit moet je zien zonder te
        // lezen. Dezelfde vorm als op de knop in de zijbalk.
        { id: 'verzoeken', icoon: 'hourglass',
          label: `Verzoeken${totaal ? `<span class="dm-subtab-penning">${totaal > 9 ? '9+' : totaal}</span>` : ''}`,
          ruwLabel: true, title: totaal ? `${totaal} ${totaal === 1 ? 'verzoek wacht' : 'verzoeken wachten'} op jou` : 'Alles is afgehandeld' },
      ],
      actief: _verzoekenSubTab,
      klik: (id) => `window._verzoekenSubtabKies('${id}')`,
      hulp: _verzoekenSubTab === 'gunnen' ? 'dm_gunnen' : 'dm_verzoeken',
    })}</div>

    <div class="dm-verz-paneel" data-sub="gunnen"${_verzoekenSubTab === 'gunnen' ? '' : ' hidden'}>
      <div class="dm-feature-section">
        ${_gunnenHtml(spelers, badges)}
      </div>
    </div>

    <div class="dm-verz-paneel" data-sub="verzoeken"${_verzoekenSubTab === 'verzoeken' ? '' : ' hidden'}>
    <div class="dm-feature-section" style="text-align:right;padding-bottom:0">
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.verzoekenRefresh()" title="Opnieuw ophalen">${icon('refresh-cw')} Opnieuw ophalen</button>
    </div>

    <!-- De volgorde volgt waar een verzoek over gáát: eerst zijn personage,
         dan zijn spullen en geld, dan de diensten die hij bezoekt. Dat stond
         door elkaar — spreuken, voorwerpen, het strijdperk, een winkel,
         multiclassen, lenen — en dan moet je elke keer zoeken.
         De koppen hebben alle negen dezelfde vorm: icoon, naam, aantal, boekje. -->
    <div class="dm-verzoek-groep">Zijn personage</div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('user')} Nieuw personage ${concepten.length ? `(${concepten.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_personage')}</span></div>
      ${conceptHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('sparkles')} Spreuken ${spreuken.length ? `(${spreuken.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_spreuken')}</span></div>
      ${spreukHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('user')} Multiclassen ${multiclass.length ? `(${multiclass.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_multiclass')}</span></div>
      ${mcHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-verzoek-groep">Zijn spullen en zijn beurs</div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('package')} Voorwerpen ${voorwerpen.length ? `(${voorwerpen.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_voorwerpen')}</span></div>
      ${itemHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('coins')} Beurs ${beurs.length ? `(${beurs.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_beurs')}</span></div>
      ${beursHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('coins')} Verkopen ${verkopen.length ? `(${verkopen.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_verkoop')}</span></div>
      ${verkoopHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('coins')} Wil lenen ${leningen.length ? `(${leningen.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_lening')}</span></div>
      ${leenHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('lock')} Onderpand ${onderpand.length ? `(${onderpand.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_onderpand')}</span></div>
      ${onderpandHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-verzoek-groep">De diensten</div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('search')} Onderzoek ${dossiers.length ? `(${dossiers.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_verzoeken_onderzoek')}</span></div>
      ${dossierHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('venetian-mask')} Praatjes ${geruchten.length ? `(${geruchten.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_detective_geruchten')}</span></div>
      ${geruchtHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>

    <div class="dm-feature-section">
      <div class="dm-section-label">${icon('crossed-swords', { cls: 'icon-gi' })} In het strijdperk ${arenaInschrijvingen.length ? `(${arenaInschrijvingen.length})` : ''}<span class="dm-sectie-hulp">${helpBtn('dm_gokhuis_inschrijvingen')}</span></div>
      ${arenaHtml || '<p class="dm-hint">Niets openstaand.</p>'}
    </div>
    </div>`;
}

const _PM_METHODE = { array: 'standaardreeks', pointbuy: 'point buy', rollen: 'gerold', vrij: 'zelf ingevuld' };
function _pmMethodeLabel(m) { return _PM_METHODE[m] || 'onbekend'; }

// Gunnen is het moment waarop het personage ontstaat: kaartje, profiel, HP en
// party in één keer. Terugsturen vraagt om een reden — de speler leest hem
// zodra hij zijn concept weer opent, en zonder reden weet hij niets.
window.dmPanel.conceptBesluit = async (id, besluit) => {
  let reden = '';
  if (besluit === 'terug') {
    reden = prompt('Wat moet er anders? Dit leest hij als hij verder gaat.') || '';
    if (!reden.trim()) return;
  } else if (!confirm('Dit personage aanmaken en bij zijn party zetten?')) return;
  try {
    await api.conceptBesluit(id, besluit, reden);
    window._showToast?.(besluit === 'gunnen' ? 'Het personage staat klaar.' : 'Teruggestuurd.');
    _renderVerzoeken();
  } catch (e) { alert('Dat lukte niet: ' + (e.message || e)); }
};

// Welke van de twee in beeld staat. Wisselen hoeft niets op te halen: allebei
// de panelen staan er al.
let _verzoekenSubTab = 'gunnen';
window._verzoekenSubtabKies = (id) => {
  _verzoekenSubTab = id;
  const el = document.querySelector('.dm-tab-content[data-tab="verzoeken"]');
  if (!el) return;
  el.querySelectorAll('.dm-verz-paneel').forEach(p => { p.hidden = p.dataset.sub !== id; });
  el.querySelectorAll('.dm-subtab-btn').forEach(b => b.classList.toggle('active', b.dataset.subtab === id));
};

// De brieven van één speler, als uitklapper. Stond als losse lus in de
// geschiedenis; nu staat hij binnen zijn party, zodat je ziet wie bij wie
// hoort voordat je een brief zoekt.
window._berichtenGroepToggle = (gid, open) => {
  if (open) _berichtenOpenGroep.add(gid); else _berichtenOpenGroep.delete(gid);
};

function _berichtenSpelerHtml(spelers) {
  return spelers.map(p => {
        const msgs = (_berichtenData[p.id] || []).slice().reverse();
        if (!msgs.length) return '';
        const unread = msgs.filter(m => !m.gelezen && !m.deletedAt).length;
        const limiet = _berichtenLimiet[p.id] || _BERICHTEN_PAGINA;
        const getoond = msgs.slice(0, limiet);
        const resterend = msgs.length - getoond.length;
        const open = _berichtenOpenPid.has(p.id);
        return `
          <details class="bericht-history-group" ${open ? 'open' : ''}
            ontoggle="window._berichtenGroupToggle && window._berichtenGroupToggle('${escArg(p.id)}', this.open)">
            <summary class="bericht-history-head">
              <span class="bericht-history-name">${esc(p.name)}</span>
              <span class="bericht-history-counts">
                <span class="bericht-history-count" title="Aantal berichten">${msgs.length}</span>
                ${unread ? `<span class="bericht-history-unread-count" title="Ongelezen berichten">${unread} ongelezen</span>` : ''}
              </span>
            </summary>
            <div class="bericht-history-body">
              ${getoond.map(m => {
                if (m.type === 'brief') {
                  // Brief: rijke documentkaart
                  return `
                    <div class="bericht-history-item bericht-history-brief${m.deletedAt ? ' bericht-history-brief--deleted' : ''}${m.gelezen ? '' : ' bericht-history-unread'}">
                      <div class="bericht-history-row">
                        <div style="flex:1;min-width:0">
                          ${m.titel ? `<div class="bericht-brief-titel">${esc(m.titel)}</div>` : ''}
                          ${m.afzender ? `<div class="bericht-brief-afzender">Van: <em>${esc(m.afzender)}</em>${m.entityId ? ` <button class="herberg-bubble-card-btn" style="font-size:0.6rem;padding:1px 3px" onclick="window._openDetail('${escArg(m.entityType)}','${escArg(m.entityId)}')" title="Open kaartje">${icon('arrow-up-right')}</button>` : ''}</div>` : ''}
                          <div class="bericht-brief-tekst-preview">${esc(m.tekst.substring(0, 120))}${m.tekst.length > 120 ? '…' : ''}</div>
                        </div>
                        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0">
                          <button class="dm-btn dm-btn-icon dm-btn-sm" onclick="window._berichtOpenFull('${escArg(p.id)}','${escArg(m.id)}')" title="Volledig bericht openen">${icon('maximize-2')}</button>
                          ${m.deletedAt ? `<span class="bericht-brief-deleted-badge" title="Weggegooid op ${_fmtDate(m.deletedAt)}">${icon('trash')} weggegooid</span>` : ''}
                        </div>
                      </div>
                      <span class="bericht-history-meta">${_fmtDate(m.timestamp)}${m.gelezen ? ' · gelezen' : ' · ongelezen'}${m.deletedAt ? ' · weggegooid' : ''}</span>
                    </div>`;
                }
                // Gewoon bericht
                return `
                  <div class="bericht-history-item${m.gelezen ? '' : ' bericht-history-unread'}">
                    <div class="bericht-history-row">
                      <span class="bericht-history-tekst">${esc(m.tekst)}</span>
                      <button class="dm-btn dm-btn-icon dm-btn-sm" onclick="window._berichtOpenFull('${escArg(p.id)}','${escArg(m.id)}')" title="Volledig bericht openen">${icon('maximize-2')}</button>
                      <button class="bericht-del-btn" title="Verwijder" onclick="window._berichtDmDelete('${escArg(p.id)}','${escArg(m.id)}')">${icon('x')}</button>
                    </div>
                    <span class="bericht-history-meta">${_fmtDate(m.timestamp)}${m.gelezen ? ' · gelezen' : ' · ongelezen'}</span>
                  </div>`;
              }).join('')}
              ${resterend > 0 ? `
                <button class="dm-btn dm-btn-sm dm-btn-ghost bericht-meer-btn" style="width:100%;margin-top:4px"
                  onclick="window._berichtenMeer('${escArg(p.id)}')">
                  ${icon('chevron-right')} Toon ${Math.min(_BERICHTEN_PAGINA, resterend)} oudere (nog ${resterend})
                </button>` : ''}
            </div>
          </details>`;
  }).join('');
}

async function _renderBerichten() {
  const el = document.querySelector('.dm-tab-content[data-tab="berichten"]');
  if (!el) return;
  el.innerHTML = _dmLoading();

  try {
    const [berichtenRes, sjablonenRes, allPersonages, groepen] = await Promise.all([
      api.getBerichten(),
      api.getSjablonen().catch(() => ({ sjablonen: [] })),
      api.listEntities('personages').catch(() => []),
      api.listGroups().catch(() => []),
    ]);
    // DM response: { spelers: [{ characterId, name, berichten }] }
    _sjablonen = sjablonenRes.sjablonen || [];
    _berichtenData = {};
    for (const s of (berichtenRes.spelers || [])) {
      _berichtenData[s.characterId] = s.berichten || [];
    }
    // Alle speler-personages als keuzemogelijkheid (ongeacht campagnezichtbaarheid)
    _berichtenSpelers = allPersonages.filter(p => p.subtype === 'speler');
    _berichtenNPCs    = allPersonages.filter(p => p.subtype !== 'speler');
    // listGroups geeft { groups: [...] } terug
    window._berichtenGroepen = groepen.groups || groepen || [];
  } catch (err) {
    el.innerHTML = _dmLoading(`Fout: ${esc(err.message)}`);
    return;
  }

  const totalUnread = Object.values(_berichtenData).flat().filter(m => !m.gelezen && !m.deletedAt).length;

  el.innerHTML = `
    ${_dmTabHead({ icon: 'mail', title: 'Post', sub: totalUnread ? `${totalUnread} ongelezen` : '', actions: helpBtn('dm_berichten') })}
    <div class="dm-feature-section">

      <!-- ═══ STUUR BRIEF (rijker format) ═══ -->
      <div class="dm-section-label">${icon('mail')} Stuur brief<span class="dm-sectie-hulp">${helpBtn('dm_post_brief')}</span></div>
      <div class="bericht-compose post-compose">

        <!-- Ontvanger -->
        <div class="dm-form-row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <label class="dm-form-label" style="min-width:60px">Aan</label>
          <select id="post-ontvanger-type" class="dm-select" style="width:110px;flex-shrink:0" onchange="window._postOntvangerTypeChange()">
            <option value="speler">Speler</option>
            <option value="groep">Hele party</option>
          </select>
          <select id="post-ontvanger-speler" class="dm-select" style="flex:1;min-width:110px">
            <option value="">— Kies speler —</option>
            ${_berichtenSpelers.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
          </select>
          <select id="post-ontvanger-groep" class="dm-select hidden" style="flex:1;min-width:110px">
            <option value="">— Kies groep —</option>
            ${(window._berichtenGroepen || []).map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}
          </select>
        </div>

        <!-- Afzender -->
        <!-- Eén veld voor de afzender, net als bij een deelnemer in een gevecht:
             kies een kaartje uit de lijst, of typ gewoon een naam. Het waren er
             twee — een vrij naamveld én een NPC-zoeker — en dan is niet te zien
             welk van de twee telt. -->
        <div class="dm-form-row" style="gap:6px;flex-wrap:wrap;align-items:center">
          <label class="dm-form-label" style="min-width:60px" for="post-afzender">Van</label>
          <input id="post-afzender" type="text" class="dm-input" list="post-afzender-dl" autocomplete="off"
            placeholder="Zoek een kaartje, of typ een naam…" style="flex:1;min-width:180px"
            onchange="window._postAfzenderKies(this)">
          <datalist id="post-afzender-dl">
            ${(_berichtenNPCs || []).map(e => `<option value="${esc(e.name)}">${esc(e.data?.rol || 'personage')}</option>`).join('')}
          </datalist>
          <input type="hidden" id="post-npc">
        </div>

        <!-- Titel -->
        <div class="dm-form-row" style="flex-direction:column;gap:4px">
          <label class="dm-form-label">Onderwerp</label>
          <input id="post-titel" type="text" class="dm-input" style="width:100%">
        </div>

        <!-- In-world datum -->
        <div class="dm-form-row" style="flex-direction:column;gap:4px">
          <label class="dm-form-label">Datum (in de spelwereld)</label>
          <input id="post-datum" type="text" class="dm-input" style="width:100%">
        </div>

        <!-- Briefstijl / thema -->
        <!-- Twee dingen die allebei "stijl" heten maar iets anders doen: het
             **briefhoofd** (van wie komt hij: Ursula, De Gock) en het
             **handschrift** (hoe de tekst eruitziet). Dat tweede is dezelfde
             lijst als bij documenten, zodat dezelfde schrijver er overal
             hetzelfde uitziet. -->
        <div class="dm-form-row" style="flex-direction:column;gap:4px">
          <label class="dm-form-label" for="post-stijl">Handschrift</label>
          <select id="post-stijl" class="dm-select" style="width:100%">
            ${(window.BRIEF_STIJLEN || [{ value: '', label: 'Standaard' }])
              // "Automatisch (volgt het type)" slaat op het documenttype; een
              // snelle brief heeft er geen, dus daar heet het gewoon standaard.
              .map(st => `<option value="${esc(st.value)}">${esc(st.value ? st.label : 'Standaard — oud handschrift')}</option>`).join('')}
          </select>
        </div>

        <div class="dm-form-row" style="flex-direction:column;gap:4px">
          <label class="dm-form-label" for="post-thema">Briefhoofd</label>
          <select id="post-thema" class="dm-select" style="width:100%">
            <option value="">Geen — gewoon perkament</option>
            <option value="ursula">Madame Ursula — lila brief</option>
            <option value="gock">De Gock — logo &amp; typemachine</option>
            <option value="tweespalt">De Tweespalt — haastig briefje</option>
            <option value="heeren">De Heeren van de Nacht — schaduwbrief</option>
          </select>
        </div>

        <!-- Tekst -->
        <div class="dm-form-row" style="flex-direction:column;gap:4px">
          <label class="dm-form-label">Inhoud</label>
          <textarea id="post-tekst" class="dm-textarea" rows="5" placeholder="Schrijf de brief hier…" style="resize:vertical;font-family:'IM Fell English',serif;font-size:0.95rem"></textarea>
        </div>

        <div class="dm-form-row dm-post-voet">
          <button class="dm-btn dm-btn-primary" onclick="window.dmPanel.postSend()" title="De brief versturen">${icon('mail')} Versturen</button>
          <span id="post-klad" class="dm-post-klad" hidden>${icon('feather')} Kladje bewaard
            <button type="button" class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._postKladWeg()">${icon('trash')} Weggooien</button></span>
        </div>
        <div id="post-send-status" class="bericht-status hidden"></div>
      </div>

      <!-- ═══ GESCHIEDENIS ═══ -->
      <div class="dm-section-label" style="margin-top:16px">Geschiedenis<span class="dm-sectie-hulp">${helpBtn('dm_post_geschiedenis')}</span></div>
      ${_berichtenSpelers.length === 0 ? '<p class="dm-empty">Geen spelers zichtbaar.</p>' : ''}
      ${(() => {
        // Per party, met de spelers eronder. Bij drie party's van vier stond
        // hier anders één rij van twaalf namen, en dan moet je weten wie bij
        // wie hoort om de brief terug te vinden.
        const groepen = (window._groups || []).map(g => ({
          id: g.id, naam: g.name,
          spelers: _berichtenSpelers.filter(p => p.data?.groep === g.id),
        })).filter(g => g.spelers.length);
        const los = _berichtenSpelers.filter(p => !groepen.some(g => g.spelers.includes(p)));
        if (los.length) groepen.push({ id: '__los__', naam: 'Zonder party', spelers: los });
        return groepen.map(g => {
          const aantal = g.spelers.reduce((n, p) => n + (_berichtenData[p.id] || []).length, 0);
          const ongelezen = g.spelers.reduce((n, p) =>
            n + (_berichtenData[p.id] || []).filter(m => !m.gelezen && !m.deletedAt).length, 0);
          return `
          <details class="bericht-history-groep" ${_berichtenOpenGroep.has(g.id) ? 'open' : ''}
            ontoggle="window._berichtenGroepToggle('${escArg(g.id)}', this.open)">
            <summary class="bericht-history-head">
              <span class="bericht-history-name">${esc(g.naam)}</span>
              <span class="bericht-history-counts">
                <span class="bericht-history-count" title="Aantal brieven in deze party">${aantal}</span>
                ${ongelezen ? `<span class="bericht-history-unread-count">${ongelezen} ongelezen</span>` : ''}
              </span>
            </summary>
            <div class="bericht-history-groep-body">
              ${_berichtenSpelerHtml(g.spelers)}
            </div>
          </details>`;
        }).join('');
      })()}
    </div>`;
  _postKladTerug(el);
};

// ── Het kladje van een brief ──
// Alles wat je in de brief zet staat meteen in de browser, en komt terug zodra dit tabblad
// opnieuw tekent. Het gaat weg als je verstuurt, of als je het weggooit.
const _POST_VELDEN = ['ontvanger-type', 'ontvanger-speler', 'ontvanger-groep', 'afzender', 'npc', 'titel', 'datum', 'stijl', 'thema', 'tekst'];
const _postKlad = () => maakConcept(`postKlad:${huidigeCampagne()}`);
function _postKladZet() {
  const g = (k) => document.getElementById(`post-${k}`)?.value || '';
  const velden = Object.fromEntries(_POST_VELDEN.map(k => [k, g(k)]));
  // Alleen "Speler" in de keuzelijst is nog geen brief.
  const iets = ['afzender', 'titel', 'datum', 'tekst', 'ontvanger-speler', 'ontvanger-groep'].some(k => velden[k].trim());
  if (iets) _postKlad().zet(velden); else _postKlad().weg();
  const regel = document.getElementById('post-klad');
  if (regel) regel.hidden = !iets;
}
function _postKladTerug(el) {
  const k = _postKlad().lees();
  if (k) {
    for (const [veld, w] of Object.entries(k)) { const e = document.getElementById(`post-${veld}`); if (e && w) e.value = w; }
    window._postOntvangerTypeChange();
    document.getElementById('post-klad').hidden = false;
  }
  const bak = el.querySelector('.post-compose');
  bak?.addEventListener('input', _postKladZet);
  bak?.addEventListener('change', _postKladZet);
}
window._postKladWeg = () => { _postKlad().weg(); _renderBerichten(); };

window._berichtenGroupToggle = (pid, open) => {
  if (open) _berichtenOpenPid.add(pid); else _berichtenOpenPid.delete(pid);
};

// Volledig bericht openen in een modal (de lijst toont een afgekorte preview).
window._berichtOpenFull = (pid, msgId) => {
  const m = (_berichtenData[pid] || []).find(x => x.id === msgId);
  if (!m) return;
  const naar = _berichtenSpelers.find(p => p.id === pid)?.name || '';
  const isBrief = m.type === 'brief';
  const meta = [];
  if (m.afzender) meta.push(`Van: <em>${esc(m.afzender)}</em>`);
  if (naar)       meta.push(`Aan: <em>${esc(naar)}</em>`);
  if (m.datum)    meta.push(esc(m.datum));
  const body = `
    <div style="padding:2px">
      ${meta.length ? `<div class="dm-hint" style="margin-bottom:10px">${meta.join(' · ')}</div>` : ''}
      <div style="white-space:pre-wrap;font-family:'IM Fell English',serif;font-size:1rem;line-height:1.55;color:#2a1a08">${esc(m.tekst)}</div>
      <div class="dm-hint" style="margin-top:12px;font-size:11px">${_fmtDate(m.timestamp)}${m.gelezen ? ' · gelezen' : ' · ongelezen'}${m.deletedAt ? ' · weggegooid' : ''}</div>
    </div>`;
  window.app.openModal(m.titel || (isBrief ? 'Brief' : 'Geheim bericht'), isBrief ? 'Brief' : 'Geheim bericht', body);
};
window._berichtenMeer = (pid) => {
  _berichtenLimiet[pid] = (_berichtenLimiet[pid] || _BERICHTEN_PAGINA) + _BERICHTEN_PAGINA;
  _berichtenOpenPid.add(pid);   // blijf uitgeklapt na re-render
  _renderBerichten();
};

function _fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) + ' ' +
         d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
};

window._berichtDmDelete = async (characterId, msgId) => {
  try {
    await api.deleteBericht(characterId, msgId);
    _renderBerichten();
  } catch { /* ok */ }
};

// Schakel speler/groep dropdown bij brief-ontvanger
window._postOntvangerTypeChange = () => {
  const type = document.getElementById('post-ontvanger-type')?.value;
  document.getElementById('post-ontvanger-speler')?.classList.toggle('hidden', type !== 'speler');
  document.getElementById('post-ontvanger-groep')?.classList.toggle('hidden', type !== 'groep');
};

// De afzender: één veld voor twee gevallen. Staat de getypte naam in de lijst,
// dan hangt de brief aan dat kaartje (en kan de speler het openen); staat hij
// er niet in, dan is het gewoon een naam — een anonieme boodschapper hoeft geen
// kaartje te hebben.
window._postAfzenderKies = (veld) => {
  const naam = (veld?.value || '').trim();
  const hidden = document.getElementById('post-npc');
  const npc = naam ? _berichtenNPCs.find(n => (n.name || '').toLowerCase() === naam.toLowerCase()) : null;
  if (hidden) hidden.value = npc ? npc.id : '';
};

// ── NPC zoek-combobox (oude vorm; blijft staan voor wie hem nog aanroept) ──
window._postNpcSearch = (q) => {
  const dd = document.getElementById('post-npc-dropdown');
  if (!dd) return;
  const matches = q.trim()
    ? _berichtenNPCs.filter(n => n.name.toLowerCase().includes(q.toLowerCase()))
    : _berichtenNPCs;
  if (!matches.length) { dd.classList.remove('open'); return; }
  dd.innerHTML = [
    `<div class="post-npc-item post-npc-item--none" onmousedown="window._postNpcSelect('','')">— Geen NPC-link —</div>`,
    ...matches.map(n =>
      `<div class="post-npc-item" onmousedown="window._postNpcSelect('${escArg(n.id)}','${escArg(n.name)}')">${esc(n.name)}</div>`)
  ].join('');
  dd.classList.add('open');
};

window._postNpcClose = () => {
  document.getElementById('post-npc-dropdown')?.classList.remove('open');
};

window._postNpcSelect = (id, name) => {
  const hidden   = document.getElementById('post-npc');
  const search   = document.getElementById('post-npc-search');
  const afzender = document.getElementById('post-afzender');
  if (hidden) hidden.value  = id;
  if (search) search.value  = name;
  if (afzender && !afzender.value.trim() && name) afzender.value = name;
  window._postNpcClose();
};

async function _postSend() {
  const ontvangerType  = document.getElementById('post-ontvanger-type')?.value;
  const spelerId       = document.getElementById('post-ontvanger-speler')?.value;
  const groepId        = document.getElementById('post-ontvanger-groep')?.value;
  const titel          = document.getElementById('post-titel')?.value.trim();
  const tekst          = document.getElementById('post-tekst')?.value.trim();
  const afzender       = document.getElementById('post-afzender')?.value.trim();
  const datum          = document.getElementById('post-datum')?.value.trim();
  const npcId          = document.getElementById('post-npc')?.value;
  const thema          = document.getElementById('post-thema')?.value || '';
  const briefstijl     = document.getElementById('post-stijl')?.value || '';
  const statusEl       = document.getElementById('post-send-status');

  if (!tekst) {
    if (statusEl) { statusEl.textContent = 'Vul een briefinhoud in.'; statusEl.className = 'bericht-status bericht-status--err'; statusEl.classList.remove('hidden'); }
    return;
  }
  if (ontvangerType === 'speler' && !spelerId) {
    if (statusEl) { statusEl.textContent = 'Kies een speler.'; statusEl.className = 'bericht-status bericht-status--err'; statusEl.classList.remove('hidden'); }
    return;
  }
  if (ontvangerType === 'groep' && !groepId) {
    if (statusEl) { statusEl.textContent = 'Kies een party/groep.'; statusEl.className = 'bericht-status bericht-status--err'; statusEl.classList.remove('hidden'); }
    return;
  }

  const npc = npcId ? _berichtenNPCs.find(n => n.id === npcId) : null;

  // Vul een passende afzender in als er geen is gekozen
  const THEMA_AFZENDER = { ursula: 'De waarzegger', gock: 'De detective', tweespalt: 'Het gokhuis', heeren: 'De Heeren van de Nacht' };
  const afzenderDef = afzender || (thema ? THEMA_AFZENDER[thema] : '');

  const payload = {
    titel,
    tekst,
    afzender: afzenderDef,
    datum,
    thema,
    briefstijl,
    entityId:   npc ? npc.id   : null,
    entityType: npc ? 'personages' : null,
    characterId: ontvangerType === 'speler' ? spelerId : null,
    groepId:     ontvangerType === 'groep'  ? groepId  : null,
  };

  try {
    const r = await api.sendPost(payload);
    _postKlad().weg();
    if (statusEl) {
      statusEl.textContent = `✓ Brief verstuurd${r.created > 1 ? ` (${r.created} ontvangers)` : ''}`;
      statusEl.className = 'bericht-status bericht-status--ok';
      statusEl.classList.remove('hidden');
    }
    // Reset formulier
    document.getElementById('post-titel').value      = '';
    document.getElementById('post-tekst').value      = '';
    document.getElementById('post-afzender').value   = '';
    document.getElementById('post-datum').value      = '';
    document.getElementById('post-npc').value        = '';
    const zoek = document.getElementById('post-npc-search'); if (zoek) zoek.value = '';
    const themaSel = document.getElementById('post-thema'); if (themaSel) themaSel.value = '';
    setTimeout(() => _renderBerichten(), 400);
  } catch (err) {
    if (statusEl) { statusEl.textContent = 'Fout: ' + err.message; statusEl.className = 'bericht-status bericht-status--err'; statusEl.classList.remove('hidden'); }
  }
};

window._berichtenToggleSjablonen = () => {
  const el = document.getElementById('bericht-sjablonen-lijst');
  if (el) el.classList.toggle('hidden');
};

window._berichtenUseSjabloon = (index) => {
  const s = _sjablonen[index];
  if (!s) return;
  const ta = document.getElementById('bericht-tekst');
  if (ta) ta.value = s;
  document.getElementById('bericht-sjablonen-lijst')?.classList.add('hidden');
};

window._berichtenSaveCurrentAsSjabloon = async () => {
  const tekst = document.getElementById('bericht-tekst')?.value.trim();
  if (!tekst) return;
  if (_sjablonen.includes(tekst)) return;
  _sjablonen.push(tekst);
  if (_sjablonen.length > 20) _sjablonen = _sjablonen.slice(-20);
  try {
    await api.saveSjablonen(_sjablonen);
    _renderBerichten();
  } catch { /* ok */ }
};

async function _berichtSend() {
  const ontvangerId = document.getElementById('bericht-ontvanger')?.value;
  const tekst       = document.getElementById('bericht-tekst')?.value.trim();
  const statusEl    = document.getElementById('bericht-send-status');

  if (!ontvangerId || !tekst) {
    if (statusEl) { statusEl.textContent = 'Kies een speler en voer een bericht in.'; statusEl.className = 'bericht-status bericht-status--err'; }
    return;
  }

  try {
    await api.sendBericht({ characterId: ontvangerId, tekst });
    if (statusEl) { statusEl.textContent = '✓ Bericht verstuurd'; statusEl.className = 'bericht-status bericht-status--ok'; }
    document.getElementById('bericht-tekst').value = '';
    setTimeout(() => _renderBerichten(), 400);
  } catch (err) {
    if (statusEl) { statusEl.textContent = 'Fout: ' + err.message; statusEl.className = 'bericht-status bericht-status--err'; }
  }
  if (statusEl) statusEl.classList.remove('hidden');
};

async function _sjabloonDelete(index) {
  _sjablonen.splice(index, 1);
  try { await api.saveSjablonen(_sjablonen); } catch { /* ok */ }
  _renderBerichten();
};

// ── DM Instellingen ───────────────────────────────────────────────────────────
// Was een modal boven de Meesterkamer; nu een tab als alle andere, zodat je er
// niet uit hoeft te klikken om iets anders te bekijken. De oude naam blijft
// bestaan voor wie hem nog aanroept.
window._dmInstellingenOpen = () => _switchTab('instellingen');
window._dmInstellingenClose = () => {};

// Zet één speler op aanwezig/afwezig voor deze sessie. We sturen de hele lijst
// mee (niet één wijziging), zodat er geen samenvoeg-gedoe op de server nodig is.
async function _aanwezigheidToggle(groepId, charId) {
  try {
    const gr = await api.listGroups();
    const g  = (gr.groups || []).find(x => x.id === groepId);
    const weg = new Set(g?.afwezig || []);
    weg.has(charId) ? weg.delete(charId) : weg.add(charId);
    const res = await api.setAanwezigheid(groepId, [...weg]);
    if (groepId === window._activeGroupId) window._groepAfwezig = res.afwezig || [];
    _renderInstellingen();
    await _partyKaartVul(groepId);
  } catch (e) {
    _showToast(`${icon('x')} Aanwezigheid opslaan mislukt`);
  }
}

// Een personage aan een party koppelen (of eruit halen) vanuit de Meesterkamer.
// Verhuizen laat meer achter dan dit ene veld — voorwerpbezit en onthullingen
// horen bij de party — dus daar waarschuwen we voor, net als in de editor.
async function _partyNaarGroep(entityId, naam, groepId, vraag) {
  if (vraag && !confirm(vraag)) return false;
  try {
    const e = await api.getEntity('personages', entityId);
    await api.updateEntity('personages', entityId, { data: { ...(e.data || {}), groep: groepId } });
    return true;
  } catch (err) {
    alert('Koppelen mislukt: ' + (err.message || err));
    return false;
  }
}

async function _partyLidErbij(groepId, veld) {
  const naam = (veld?.value || '').trim();
  if (!naam) return;
  let lijst = [];
  try { lijst = (await api.listEntities('personages') || []).filter(e => e.subtype === 'speler'); } catch { /* ok */ }
  const doel = lijst.find(e => e.name.toLowerCase() === naam.toLowerCase());
  if (!doel) {
    veld.classList.add('dm-input--err');
    setTimeout(() => veld.classList.remove('dm-input--err'), 900);
    return;
  }
  const oude = doel.data?.groep || '';
  const vraag = oude && oude !== groepId
    ? `${doel.name} zit al in een andere party.\n\nVerhuizen? Voorwerpkaartjes en wat die party al ontdekt had blijven daar achter; losse boedelregels en geld gaan mee.`
    : '';
  if (await _partyNaarGroep(doel.id, doel.name, groepId, vraag)) {
    _showToast(`${icon('check')} ${doel.name} gekoppeld aan de party`);
    _renderInstellingen();
    await _partyKaartVul(groepId);
  }
  veld.value = '';
}

// Losmaken zet alleen `data.groep` leeg — maar wat de party over hem bijhoudt
// blijft in `dmState.groups[gid]` staan. Daarom haalt de vraag eerst de stand
// op: "onthullingen blijven achter" zegt niets, "3 voorwerpen (5 stuks)" wel.
// Mislukt dat ophalen, dan gaat de vraag gewoon door zonder getallen — het is
// een waarschuwing, geen voorwaarde.
async function _partyLidWeg(entityId, naam, party, gid = '') {
  let stand = null;
  if (gid) { try { stand = await api.partyLidStand(gid, entityId); } catch { /* ok */ } }
  const regels = [
    `${naam} losmaken van ${party}?`,
    '',
    'Hij houdt zijn eigen blad, boedelregels en beurs, maar hoort daarna bij géén party — en ziet dus niets meer van deze campagne.',
    '',
  ];
  if (stand) {
    regels.push(`Wat bij ${party} blijft staan:`);
    regels.push(stand.voorwerpen
      ? `· ${stand.voorwerpen} voorwerpkaartje${stand.voorwerpen === 1 ? '' : 's'} op zijn naam${stand.aantal > stand.voorwerpen ? ` (${stand.aantal} stuks)` : ''}`
      : '· geen voorwerpkaartjes op zijn naam');
    if (stand.charges) regels.push(`· de charges die hij van ${stand.charges} voorwerp${stand.charges === 1 ? '' : 'en'} verbruikt had`);
    regels.push(`· wat de party ontdekt heeft: ${stand.partyGeheimen} kaartjes met onthulde geheimen, ${stand.partyKaartjes} zichtbare kaartjes`);
    regels.push('');
    regels.push('Dat laatste hoort bij de party en niet bij hem, dus het gaat nooit mee — ook niet naar een andere party.');
  } else {
    regels.push(`Voorwerpkaartjes en onthullingen blijven bij ${party}.`);
  }
  if (!confirm(regels.join('\n'))) return;
  if (await _partyNaarGroep(entityId, naam, '', '')) {
    _showToast(`${icon('check')} ${naam} losgemaakt van de party`);
    _renderInstellingen();
    await _partyKaartVul(gid);
  }
}

// Het party-kaartje: alles van één party bij elkaar. Het haalt zijn naam vooraf
// op, zodat de venstertitel de party noemt en niet "Party".
async function _partyOpen(gid) {
  let naam = 'Party';
  try { naam = ((await api.listGroups()).groups || []).find(g => g.id === gid)?.name || naam; } catch { /* ok */ }
  window.app.openModal(naam, 'party', `<div id="dm-party-kaart" data-gid="${gid}">${_dmLoading('Laden…')}</div>`, 'inst_partys');
  await _partyKaartVul(gid);
}

async function _partyActiefMaken(gid) {
  try {
    await api.switchGroup(gid);
    _showToast(`${icon('check')} Party actief gemaakt`);
    _renderInstellingen();
    await _partyKaartVul(gid);
  } catch (err) { alert('Wisselen mislukt: ' + err.message); }
}

async function _dmWachtwoordStatus() {
  const el = document.getElementById('dm-pw-status');
  if (!el) return;
  try {
    const r = await api.dmWachtwoordStatus();
    // Alleen melden wat je moet weten: dat een leesbaar wachtwoord nog omgezet
    // wordt. Verder zwijgt hij — een slotje in het veld zegt genoeg.
    el.textContent = (r.ingesteld && !r.gehasht)
      ? 'Het huidige wachtwoord staat nog leesbaar; het wordt versleuteld zodra je opnieuw inlogt.'
      : '';
    el.classList.toggle('hidden', !el.textContent);
  } catch { el.textContent = ''; }
}

async function _dmWachtwoordOpslaan() {
  const veld = document.getElementById('dm-pw-nieuw');
  if (!veld) return;
  try {
    await api.dmWachtwoordZet(veld.value);
    veld.value = '';
    await _dmWachtwoordStatus();
    _showToast(`${icon('check')} DM-wachtwoord opgeslagen`);
  } catch (e) { alert(e.message || 'Opslaan mislukt'); }
}

// Tabletmodus zonder apart wachtwoord: je bent al ingelogd, dus dit scherm mag
// zichzelf omzetten. Scheelt een wachtwoord dat op tafel ligt mee te kijken.
function _naarTabletmodus() {
  if (!confirm('Dit scherm omzetten naar tabletmodus?\n\nJe ziet dan alleen nog wat de party te zien krijgt. Terug kan met het kruisje rechtsboven.')) return;
  try { localStorage.setItem('displayMode', '1'); } catch { /* ok */ }
  location.reload();
}

// Instellingen is één lange kolom. Elke sectie is daarom een <details>: de DM
// klapt dicht wat hij niet nodig heeft. De stand bewaren we in localStorage —
// niet in de DOM — want half het paneel hertekent zichzelf na elke wijziging
// (party erbij, wachtwoord, modules) en dan zou alles weer openspringen.
// We onthouden wat DICHT staat, zodat een nieuwe sectie vanzelf open begint.
const _INST_DICHT_KEY = 'grisburgh:inst-dicht';
let _instDicht = new Set();
try { _instDicht = new Set(JSON.parse(localStorage.getItem(_INST_DICHT_KEY) || '[]')); } catch { /* geen stand, alles open */ }

// ── Uitnodigingen ───────────────────────────────────────────────────────────
// Wat er openstaat. Het token staat er niet bij en kán er niet bij: we bewaren
// alleen zijn afdruk, dus de link is één keer te zien geweest. Kwijt betekent
// een nieuwe maken, en dat is één klik.
function _uitnodigingenHtml(lijst) {
  const open = lijst.filter(u => u.open);
  if (!open.length) return '';
  return `<div class="dm-uitnodigingen">
    ${open.map(u => {
      const dagen = Math.max(0, Math.ceil((new Date(u.verloopt) - Date.now()) / 864e5));
      return `<div class="dm-uitnodiging">
        <span class="dm-uitnodiging-naam">${icon('mail')} ${esc(u.naam || u.campagne)}</span>
        <span class="dm-uitnodiging-meta">/${esc(u.campagne)} · nog ${dagen} dag${dagen === 1 ? '' : 'en'} geldig</span>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.uitnodigingIn('${escArg(u.id)}')" title="Deze uitnodiging intrekken">${icon('x')}</button>
      </div>`;
    }).join('')}
  </div>`;
}

async function _uitnodigenOpen() {
  const campagne = (prompt('Voor welke campagne?\n\nEen nieuwe naam legt hem meteen aan — alleen letters, cijfers, _ en -.\nDit wordt zijn adres: grisburgh.nl/<naam>') || '').trim();
  if (!campagne) return;
  const naam = (prompt('Hoe heet die campagne? (mag je leeg laten — dan kiest hij hem zelf)') || '').trim();
  try {
    const r = await api.maakUitnodiging({ campagne, naam });
    const link = location.origin + r.pad;
    try { await navigator.clipboard.writeText(link); } catch { /* geen klembord, geen ramp */ }
    window.app.openModal('Uitnodiging klaar', '', `
      <p class="dm-hint" style="margin-top:0">Stuur deze link naar je nieuwe DM. Hij werkt <strong>één keer</strong> en
      verloopt over een week; wie hem opent kiest zijn eigen wachtwoord.</p>
      <input class="dm-input" readonly onclick="this.select()" value="${esc(link)}">
      <p class="dm-hint">Hij staat op je klembord. <strong>Bewaar hem even</strong> tot je hem verstuurd hebt —
      wij bewaren alleen een afdruk, dus hierna is hij niet meer op te vragen. Kwijt is één klik: maak een nieuwe.</p>`);
    _renderInstellingen();
  } catch (e) {
    alert('Uitnodigen lukt niet: ' + (e.message === 'Die campagne heeft al een DM met een wachtwoord'
      ? 'die campagne heeft al een DM. Zet zijn wachtwoord opnieuw als hij eruit ligt.' : (e.message || e)));
  }
}

// ── Wat er misging ──────────────────────────────────────────────────────────
// Drie soorten in één lijst, want ze beantwoorden dezelfde vraag — werkt het?
// Een **melding** komt van een mens en staat bovenaan: daar wacht iemand op een
// antwoord. Een fout uit de **browser** of van de **server** is geteld: honderd
// keer dezelfde fout is één regel met honderd erachter.
const _FOUT_SOORT = {
  melding: { label: 'Gemeld', icoon: 'message-circle' },
  client:  { label: 'Browser', icoon: 'x' },
  server:  { label: 'Server', icoon: 'x' },
};

function _foutWanneer(iso) {
  if (!iso) return '';
  const d = new Date(iso), nu = Date.now();
  const min = Math.round((nu - d.getTime()) / 60000);
  if (min < 1) return 'net';
  if (min < 60) return min + ' min geleden';
  if (min < 60 * 24) return Math.round(min / 60) + ' uur geleden';
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
}

function _foutenHtml(lijst) {
  if (!lijst.length) {
    return `<p class="dm-hint" style="margin:0">Niets te melden. Fouten in de browser en op de server komen
      hier vanzelf terecht, en wat een DM zelf meldt met het tabje naast de dobbelsteen ook.</p>`;
  }
  const rijen = lijst.slice(0, 40).map(f => {
    const s = _FOUT_SOORT[f.soort] || _FOUT_SOORT.client;
    const melding = f.soort === 'melding' ? (f.toelichting || f.melding) : f.melding;
    return `<div class="dm-fout dm-fout--${esc(f.soort)}">
      <div class="dm-fout-kop">
        <span class="dm-fout-soort">${icon(s.icoon)} ${esc(s.label)}</span>
        ${f.aantal > 1 ? `<span class="dm-fout-aantal">${f.aantal}×</span>` : ''}
        <span class="dm-fout-wanneer">${esc(_foutWanneer(f.laatst))}</span>
        <button class="dm-fout-weg" onclick="window.dmPanel.foutWeg('${escArg(f.id)}')" title="Afgehandeld — haal hem weg">${icon('check')}</button>
      </div>
      <div class="dm-fout-tekst">${esc(melding)}</div>
      <div class="dm-fout-meta">${[f.campagne, f.rol, f.waar, f.versie].filter(Boolean).map(esc).join(' · ')}</div>
      ${f.stack ? `<details class="dm-fout-stack"><summary>Stack</summary><pre>${esc(f.stack)}</pre></details>` : ''}
    </div>`;
  }).join('');
  return `${rijen}
    <div class="dm-form-row" style="margin-top:10px">
      <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.foutWeg('alles')">${icon('trash')} Alles opruimen</button>
    </div>`;
}

// ── Klaar om te spelen? ─────────────────────────────────────────────────────
// Geen formulier en niets om te bewaren: een lijst om te lezen vlak voor je
// begint. De helft kan de app zelf nakijken — meldt er een tafelscherm, zit de
// juiste party klaar, hangt er een akte in de regie-balk. De andere helft kan
// hij níét weten (de privésessie van Spotify geeft hun API niet vrij; of het
// geluid uit de juiste boxen komt weet alleen wie in de kamer zit) en draagt
// daarom een vraagteken in plaats van een vinkje. Een vinkje dat niets
// betekent is erger dan geen vinkje.
const _CHECK_ICOON = { ja: 'check', nee: 'x', vraag: 'circle-dashed' };

function _checkRegel(stand, kop, regel) {
  return `<li class="dm-check dm-check--${stand}">
    <span class="dm-check-merk">${icon(_CHECK_ICOON[stand] || 'circle-dashed')}</span>
    <span class="dm-check-tekst"><strong>${esc(kop)}</strong><span>${regel}</span></span>
  </li>`;
}

async function _checklistOpen() {
  let d;
  try { d = await api.getChecklist(); }
  catch (e) { alert('Nakijken lukt niet: ' + (e.message || e)); return; }

  const p = d.party || {}, m = d.muziek || {}, b = d.bereikbaarheid || {};
  const aanwezig = Math.max(0, (p.leden || 0) - (p.afwezig || 0));
  const regels = [
    _checkRegel(d.tafelschermen ? 'ja' : 'nee', 'Tafelscherm',
      d.tafelschermen
        ? `${d.tafelschermen} scherm${d.tafelschermen === 1 ? '' : 'en'} meldt zich. Wat je toont komt aan.`
        : 'Er kijkt nog niets mee. Log op het tweede scherm in en zet hem op tafelstand.'),
    _checkRegel(p.leden ? 'ja' : 'nee', 'Party',
      p.leden
        ? `<strong>${esc(p.naam || 'naamloos')}</strong> staat actief: ${aanwezig} van ${p.leden} aan tafel${p.afwezig ? `, ${p.afwezig} uitgevinkt` : ''}. Dat stuurt rust, loot en het vullen van een gevecht.`
        : 'De actieve party heeft geen personages. Rust, loot en gevechten weten dan niet over wie ze gaan.'),
    _checkRegel(d.akte ? 'ja' : 'nee', 'Akte geladen',
      d.akte
        ? `Akte ${esc(String(d.akte.num ?? '?'))} — <strong>${esc(d.akte.titel)}</strong> hangt in de regie-balk.`
        : 'Er hangt nog geen akte in de regie-balk. Druk op ▶ bij de akte die je speelt.'),
    _checkRegel('vraag', 'Bereikbaarheid',
      (b.buitenGrisburgh ? 'Je party is <strong>de stad uit</strong>: alles is dicht behalve wat je vrijstelde. ' : '')
      + (b.dienstenDicht ? `${b.dienstenDicht} dienst${b.dienstenDicht === 1 ? '' : 'en'} dicht in deze akte. ` : (b.buitenGrisburgh ? '' : 'Alle diensten open. '))
      + (b.entiteitenDicht ? `${b.entiteitenDicht} kaartje${b.entiteitenDicht === 1 ? '' : 's'} onbereikbaar. ` : '')
      + 'Klopt dat voor vanavond?'),
    _checkRegel(m.gekoppeld ? (m.apparaatNaam ? 'ja' : 'nee') : 'nee', 'Muziek',
      m.gekoppeld
        ? (m.apparaatNaam
            ? `Gekoppeld, speelt op <strong>${esc(m.apparaatNaam)}</strong>${m.doel === 'tafel' ? ' (tafelscherm)' : ''}.`
            : 'Gekoppeld, maar er is nog geen apparaat gekozen — dan komt er niets uit.')
        : 'Niet gekoppeld. Kan ook zonder, maar dan zonder muziekknoppen.'),
    _checkRegel('vraag', 'Privésessie',
      'Staat Spotify in privésessie, of houd je je sfeerlijsten buiten je smaakprofiel? Dat kan de app niet zien.'),
    _checkRegel('vraag', 'Geluid uit de goede boxen',
      'Laptop of tafelscherm op de speaker, en niet per ongeluk op de ingebouwde luidspreker. De klassieker: alles werkt, en niemand hoort het.'),
  ].join('');

  window.app.openModal('Klaar om te spelen?', '', `
    <p class="dm-hint" style="margin-top:0">Vlak voor je begint. Wat de app zelf kon nakijken staat hieronder al
    afgevinkt; een vraagteken betekent dat alleen jij het weet.</p>
    <ul class="dm-checklist">${regels}</ul>`, 'dm_checklist');
}

// ── Instellingen: drie tabjes ──
// Het paneel was één kolom van acht secties waarin campagne, party's en beheer
// door elkaar liepen. De indeling volgt nu waar je naar zoekt: wat de wereld
// is, wie er spelen, en wat alleen jou aangaat.
const _INST_SUBTABS = [
  { id: 'campagne', label: 'Campagne', icoon: 'castle' },
  { id: 'partys',   label: "Party's",  icoon: 'users' },
  { id: 'beheer',   label: 'Beheer',   icoon: 'settings' },
];
let _instSubtab = 'campagne';

// Wisselen hertekent níét: half het paneel bewaart zichzelf pas als je een veld
// verlaat, en een hertekening midden in het typen gooit dat weg. Alleen de
// panelen gaan aan en uit — en de hulpknop in de nav volgt het tabje.
function _instSubtabKies(id) {
  if (!_INST_SUBTABS.some(t => t.id === id)) return;
  _instSubtab = id;
  document.querySelectorAll('.dm-inst-paneel').forEach(el => { el.hidden = el.dataset.sub !== id; });
  document.querySelectorAll('.dm-inst-paneel').length && document.querySelectorAll('.dm-subtab-nav [data-subtab]')
    .forEach(b => b.classList.toggle('active', b.dataset.subtab === id));
  _instScrollBak()?.scrollTo({ top: 0 });
}

// ── Party's: één regel in de lijst, alles in een kaartje ──
//
// Alles van een party stond uitgeklapt in de lijst — naam, leden, wie er
// vanavond is — en het wachtwoord lag een sectie verderop bij Beheer, de beurs
// nog een sectie verder. Bij drie party's was dat een halve pagina waarin je
// moest zoeken welke regel bij welke tafel hoorde. Nu: één regel per party, en
// wat je van één party wilt weten staat bij elkaar in één venster.
function _partyRegelHtml(g, spelers) {
  const leden = spelers.filter(e => e.data?.groep === g.id);
  const weg   = (g.afwezig || []).filter(id => leden.some(e => e.id === id)).length;
  return `<button type="button" class="dm-party-regel${g.active ? ' dm-party-regel--actief' : ''}"
    onclick="window.dmPanel.partyOpen('${escArg(g.id)}')" title="Deze party openen">
    <span class="dm-party-regel-naam">${esc(g.name)}</span>
    <span class="dm-party-regel-meta">${leden.length} ${leden.length === 1 ? 'personage' : 'personages'}${weg ? ` · ${weg} afwezig` : ''}</span>
    <span class="dm-party-regel-slot" title="${g.hasPassword ? 'Er is een groepswachtwoord' : 'Nog geen groepswachtwoord'}">${icon(g.hasPassword ? 'lock' : 'lock-open')}</span>
    ${g.active ? '<span class="dm-party-regel-badge" title="De party waar jouw scherm nu naar kijkt">actief</span>' : ''}
    <span class="dm-party-regel-pijl">${icon('chevron-right')}</span>
  </button>`;
}

// Welke personages horen bij deze party? Blijvend, want het staat op hun eigen
// kaartje (`data.groep`) — niet te verwarren met wie er vanavond meespeelt.
function _partyLedenHtml(g, spelers) {
  const leden = spelers.filter(e => e.data?.groep === g.id);
  const vrij  = spelers.filter(e => (e.data?.groep || '') !== g.id);
  return `<div class="dm-subgroep-label">${icon('user')} Personages</div>
    <div class="dm-inst-leden">
      ${leden.length
        ? leden.map(e => `
          <span class="dm-lid-chip">${esc(e.name)}
            <button type="button" title="Losmaken van deze party"
              onclick="window.dmPanel.partyLidWeg('${escArg(e.id)}','${escArg(e.name)}','${escArg(g.name)}','${escArg(g.id)}')">${icon('x')}</button>
          </span>`).join('')
        : '<span class="dm-hint" style="margin:0">Nog niemand.</span>'}
      ${vrij.length ? `
        <span class="dm-lid-toevoegen">
          <input list="dm-party-pc-dl-${esc(g.id)}" class="dm-input dm-input-sm" placeholder="Personage koppelen…"
            onchange="window.dmPanel.partyLidErbij('${escArg(g.id)}', this)">
          <datalist id="dm-party-pc-dl-${esc(g.id)}">
            ${vrij.map(e => `<option value="${esc(e.name)}">${e.data?.groep ? 'nu in een andere party' : 'geen party'}</option>`).join('')}
          </datalist>
        </span>` : ''}
    </div>`;
}

// Wie doet er vanavond mee? Tijdelijk, met één klik terug — en daarom bewust
// onder een eigen kop, los van het koppelen hierboven. Bewaard worden de
// áfwezigen, zodat een personage dat erbij komt automatisch meedoet.
function _partyAanwezigHtml(g, spelers) {
  const leden = spelers.filter(e => e.data?.groep === g.id);
  if (!leden.length) return '';
  const weg = new Set(g.afwezig || []);
  return `<div class="dm-subgroep-label" title="Bepaalt wie meedoet bij rust, bij het verdelen van buit en bij het vullen van een gevecht">${icon('users')} Waarvan actief</div>
    <div class="dm-inst-aanwezig">
      ${leden.map(e => `
        <button type="button" class="dm-aanwezig-chip${weg.has(e.id) ? ' dm-aanwezig-chip--weg' : ''}"
          onclick="window.dmPanel.aanwezigheidToggle('${escArg(g.id)}','${escArg(e.id)}')"
          title="${weg.has(e.id) ? 'Doet niet mee — klik om weer mee te laten doen' : 'Doet mee — klik om als afwezig te markeren'}">
          ${icon(weg.has(e.id) ? 'x' : 'check')} ${esc(e.name)}
        </button>`).join('')}
    </div>`;
}

function _partyKaartHtml(g, spelers, beurs) {
  const leden = spelers.filter(e => e.data?.groep === g.id);
  return `
    <div class="dm-form-row">
      <label class="dm-form-label" for="dm-party-naam-${esc(g.id)}">Naam</label>
      <input id="dm-party-naam-${esc(g.id)}" class="dm-input" value="${esc(g.name)}" placeholder="Naam party"
        onchange="window._instGroepRename('${escArg(g.id)}', this.value)">
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label" for="dm-party-pw-${esc(g.id)}"
        title="${g.hasPassword ? 'Er staat een wachtwoord. Typ een nieuw om het te wijzigen, of laat leeg om het te verwijderen.' : 'Nog geen wachtwoord voor deze party'}">
        ${icon(g.hasPassword ? 'lock' : 'lock-open')} Groepswachtwoord</label>
      <input id="dm-party-pw-${esc(g.id)}" class="dm-input" type="password" autocomplete="new-password"
        placeholder="${g.hasPassword ? 'Wachtwoord wijzigen…' : 'Wachtwoord instellen…'}"
        onchange="window._instGroepSetPw('${escArg(g.id)}', this.value)">
    </div>
    ${_partyLedenHtml(g, spelers)}
    ${_partyAanwezigHtml(g, spelers)}
    <div class="dm-subgroep-label">${icon('coins')} Gedeelde beurs</div>
    ${_beursRegelHtml({ ...beurs, id: g.id, naam: g.name }, { kop: false })}
    <div class="dm-party-kaart-voet">
      ${g.active ? '<span class="dm-hint" style="margin:0">Dit is de actieve party.</span>'
                 : `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.partyActiefMaken('${escArg(g.id)}')"
                      title="Jouw scherm kijkt daarna naar deze party">${icon('users')} Deze party actief maken</button>`}
      <button class="dm-btn dm-btn-sm dm-btn-ghost dm-btn-danger"
        onclick="window._instGroepDelete('${escArg(g.id)}', '${escArg(g.name)}', ${leden.length})"
        title="Party verwijderen">${icon('trash')} Party verwijderen</button>
    </div>`;
}

// Het kaartje haalt zijn eigen gegevens op: het staat los van de lijst eronder,
// en na een wijziging (koppelen, beurs) hoort het te tonen wat er nú staat.
// Staat het venster niet open, dan doet dit niets — zo mag elke handler hem
// blind aanroepen.
async function _partyKaartVul(gid) {
  const host = document.getElementById('dm-party-kaart');
  if (!host || host.dataset.gid !== gid) return;
  let groups = [], spelers = [], beurzen = [];
  try { groups = (await api.listGroups()).groups || []; } catch { /* ok */ }
  try { spelers = (await api.listEntities('personages') || []).filter(e => e.subtype === 'speler'); } catch { /* ok */ }
  beurzen = await _beurzenLaden();
  const g = groups.find(x => x.id === gid);
  if (!g) { host.innerHTML = '<p class="dm-hint">Deze party bestaat niet meer.</p>'; return; }
  host.innerHTML = _partyKaartHtml(g, spelers, beurzen.find(b => b.id === gid) || { beurs: {} });
}

// ── Wat spelers in het Heldenboek zien ──────────────────────────────────────
// Niet elke campagne speelt met alles: de ene DM wil geen Artificer in zijn
// wereld, de andere houdt een subclass achter tot iemand hem verdient. Dat is
// smaak, dus een instelling — en campagnebreed, want het Heldenboek is een
// naslagwerk en geen onthulling per party.
//
// Een vínkje betekent **zichtbaar**; wat de DM uitvinkt bewaren we. Zo is een
// class die er morgen bij komt vanzelf zichtbaar, net als bij de
// bereikbaarheid van een dienst.
async function _instHeldenboekVullen() {
  const bak = document.getElementById('inst-heldenboek-body');
  if (!bak) return;
  const hint = bak.previousElementSibling;
  let prog, verborgen;
  try {
    prog = await api.progression();
    verborgen = (await api.meta())?.heldenboek?.verborgen || {};
  } catch (e) { if (hint) hint.textContent = 'Kon de classes niet ophalen: ' + (e.message || e); return; }
  if (hint?.classList.contains('dm-hint')) hint.remove();
  const uitC = new Set((verborgen.classes || []).map(n => String(n).toLowerCase()));
  const uitS = new Set((verborgen.subclasses || []).map(n => String(n).toLowerCase()));
  const klassen = Object.entries(prog?.classes || {});
  if (!klassen.length) { bak.innerHTML = '<p class="dm-hint">Er staan nog geen classes in deze campagne.</p>'; return; }

  const vink = (soort, naam, aan, klein) => `
    <label class="dm-form-checkbox${klein ? ' dm-hb-sub' : ''}">
      <input type="checkbox" data-hb="${esc(soort)}" value="${esc(naam)}"${aan ? ' checked' : ''}>
      <span>${esc(naam)}</span>
    </label>`;
  bak.innerHTML = `
    <div class="dm-hb-lijst">
      ${klassen.map(([naam, data]) => `
        <div class="dm-hb-groep">
          ${vink('class', naam, !uitC.has(naam.toLowerCase()), false)}
          ${Object.keys(data.subclasses || {}).map(sub =>
            vink('subclass', sub, !uitS.has(sub.toLowerCase()), true)).join('')}
        </div>`).join('')}
    </div>
    <span class="dm-hint" id="inst-hb-stand"></span>
    ${_bewaarMerk('heldenboek')}`;
}

// Eigen route, en een eigen antwoord als het niet kan: de server weigert als iemand het
// speelt, want zijn tijdlijn haalt zijn class hier vandaan. Dan gaan de vinkjes terug.
_bewaar.registreer('heldenboek', {
  lees() {
    const uit = (soort) => [...document.querySelectorAll(`#inst-heldenboek-body input[data-hb="${soort}"]`)]
      .filter(i => !i.checked).map(i => i.value);
    return { classes: uit('class'), subclasses: uit('subclass') };
  },
  async stuur(wat) {
    try {
      const r = await api.heldenboekVerborgen(wat);
      const n = (r.classes?.length || 0) + (r.subclasses?.length || 0);
      const stand = document.getElementById('inst-hb-stand');
      if (stand) stand.textContent = n ? `${n} verborgen voor spelers.` : 'Alles staat aan.';
    } catch (e) {
      const wie = e?.data?.gebruik;
      _instHeldenboekVullen();
      throw wie?.length ? new Error(`${wie.join(', ')} ${wie.length === 1 ? 'speelt' : 'spelen'} dit nog`) : e;
    }
  },
});

function _instSectie(key, kop, inhoud, acties = '') {
  return `<details class="dm-feature-section dm-inst-sectie" data-sectie="${key}"${_instDicht.has(key) ? '' : ' open'}>
    <summary class="dm-section-label">${kop}${acties ? `<span class="dm-inst-sectie-acties">${acties}</span>` : ''}</summary>
    <div class="dm-inst-sectie-body">${inhoud}</div>
  </details>`;
}

// De scrollbak van het instellingenpaneel: welke voorouder ook scrollt.
function _instScrollBak() {
  for (let el = document.getElementById('dm-instellingen-body'); el; el = el.parentElement) {
    const ov = getComputedStyle(el).overflowY;
    if ((ov === 'auto' || ov === 'scroll') && el.scrollHeight > el.clientHeight) return el;
  }
  return null;
}

async function _renderInstellingen() {
  const body = document.getElementById('dm-instellingen-body');
  // GET /meta levert dit genormaliseerd; een campagne die er nooit naar keek
  // heeft geen meta.levelup en krijgt hier toch de drie manieren te zien.
  const lu = (window.app?.state?.meta?.levelup) || { methodes: ['gemiddelde', 'app', 'tafel'], standaard: 'gemiddelde', maxLevel: 20 };
  // Staat het blok er nog niet, dan mag alles: de app heeft geen mening over
  // hoe jouw tafel zijn scores bepaalt. Alleen een beginlevel boven 1 is een
  // beslissing die je zelf neemt.
  const pm = (window.app?.state?.meta?.personageMaken)
    || { aan: true, methodes: ['array', 'pointbuy', 'rollen', 'vrij'], maxLevel: 1 };
  if (!body) return;

  // Half het paneel hertekent zichzelf na elke wijziging (party erbij,
  // wachtwoord, modules). Zonder dit sprong je daarbij naar de bovenkant van
  // het formulier terug, midden in het invullen.
  const _bak = _instScrollBak();
  const _scrollWas = _bak ? _bak.scrollTop : 0;

  // Haal data op
  const meta = window.app?.state?.meta || {};
  let groups = [], activeCampaign = '', campaigns = [];
  // Campagnebeheer is niet voor elke DM: het endpoint geeft 403 aan wie geen
  // beheerder is, en dan laten we de hele sectie weg.
  let magBeheren = false, catalogus = [], modulesPer = {}, wachtwoorden = {};
  // Hoe het ervoor staat: schijfgebruik, aantal kaartjes, wanneer er voor het
  // laatst gespeeld is. Zonder dat was dit een lijst met namen en moest je
  // `ssh` en `du` om te weten welke campagne de schijf opeet.
  let stand = {}, schijf = null, beheerCamp = '';
  try {
    const gr = await api.listGroups();
    groups = gr.groups || [];
  } catch { /* ok */ }
  try {
    const cp = await api.getCampaigns();
    campaigns    = cp.campaigns    || [];
    activeCampaign = cp.activeCampaign || '';
    catalogus    = cp.catalogus    || [];
    modulesPer   = cp.modules      || {};
    wachtwoorden = cp.wachtwoorden || {};
    stand        = cp.stand        || {};
    schijf       = cp.schijf       || null;
    beheerCamp   = cp.beheerCampagne || '';
    magBeheren   = true;
  } catch { /* geen beheerder */ }
  // Wat er misging. Alleen voor de beheerder, want het gaat over álle
  // campagnes — de DM van één campagne heeft daar niets te zoeken.
  let foutenLijst = [], uitnodigingenLijst = [];
  if (magBeheren) {
    try { foutenLijst = (await api.getFouten()).fouten || []; } catch { /* ok */ }
    try { uitnodigingenLijst = (await api.getUitnodigingen()).uitnodigingen || []; } catch { /* ok */ }
  }

  // Personages erbij, zodat we per party kunnen tonen wie er vanavond is.
  let alleSpelers = [];
  try { alleSpelers = (await api.listEntities('personages') || []).filter(e => e.subtype === 'speler'); } catch { /* ok */ }

  const groupItems = groups.map(g => _partyRegelHtml(g, alleSpelers)).join('');

  // De balkjes schalen op de grootste campagne, niet op de schijf: anders is
  // alles een streepje naast de grootste en zie je de verhouding niet.
  const grootste = Math.max(1, ...campaigns.map(c => stand[c.id]?.bytes?.totaal || 0));

  const campaignItems = campaigns.map(c => {
    const isActive = c.id === activeCampaign;
    const st = stand[c.id];
    const b  = st?.bytes?.totaal || 0;
    // Waar een campagne aandacht nodig heeft. Alleen echte signalen: een
    // melding die altijd staat leest niemand meer.
    const let_ = [];
    if (!wachtwoorden[c.id] && c.id !== beheerCamp) let_.push('geen DM-wachtwoord — niemand kan erin');
    if (st?.partysZonderWachtwoord) let_.push(`${st.partysZonderWachtwoord} party${st.partysZonderWachtwoord === 1 ? '' : "'s"} zonder wachtwoord`);
    if (st && !st.wizardKlaar && st.kaartjes === 0) let_.push('nog niet ingericht');
    return `
      <div class="campagne-card${isActive ? ' campagne-card--active' : ''}">
        <div class="campagne-card-info">
          <strong class="campagne-card-title">${esc(c.appTitle || c.id)}${c.id === beheerCamp ? '<span class="campagne-beheer">beheer</span>' : ''}</strong>
          ${c.appSubtitle ? `<span class="campagne-card-sub">${esc(c.appSubtitle)}</span>` : ''}
          <span class="campagne-card-meta">/${esc(c.id)}${st ? ` · ${st.kaartjes} kaartjes · ${st.partys} party${st.partys === 1 ? '' : "'s"} · ${st.spelers} spelers · ${st.modulesAan}/${st.modulesTotaal} onderdelen` : ''}</span>
          ${st ? `<div class="campagne-maat">
            <div class="campagne-balk"><span style="width:${Math.max(2, Math.round(b / grootste * 100))}%"></span></div>
            <span class="campagne-maat-tekst">${_mb(b)}${st.bestanden ? ` · ${st.bestanden} bestanden` : ''} · gespeeld ${_geleden(st.laatst)}</span>
          </div>` : ''}
          ${let_.length ? `<div class="campagne-let">${icon('alert-triangle')} ${let_.map(esc).join(' · ')}</div>` : ''}
        </div>
        <div class="campagne-card-actions">
          <a class="dm-btn dm-btn-sm" href="/${esc(c.id)}"
            title="Ga naar deze campagne — je logt daar in met háár DM-wachtwoord">${icon('chevron-right')} Openen</a>
          ${isActive
            ? '<span class="campagne-active-badge" title="Hier landen het kale domein en verzoeken zonder sessie">Standaard</span>'
            : `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.campagneSwitchTo('${escArg(c.id)}')"
                 title="Maak dit de standaardcampagne: waar grisburgh.nl naartoe stuurt">Als standaard</button>`}
          <!-- De beheercampagne kan niet weg: daar hangt het beheer aan, en
               wie hem weghaalt kan er daarna niet meer bij. De server weigert
               het ook, maar een knop die niets kan doen hoort er niet te
               staan. -->
          ${c.id === beheerCamp ? '' : `<button class="dm-btn dm-btn-sm dm-btn-danger"
            onclick="window.dmPanel.campagneWeg('${escArg(c.id)}')"
            title="Deze campagne weghalen">${icon('trash')}</button>`}
        </div>
        <div class="dm-form-row campagne-card-pw">
          <label class="dm-form-label" for="cpw-${esc(c.id)}"
            title="${wachtwoorden[c.id] ? 'Er staat een wachtwoord; typ een nieuw om het te vervangen' : 'Zonder wachtwoord kan niemand deze campagne in'}">
            <span id="cpw-slot-${esc(c.id)}">${wachtwoorden[c.id] ? icon('lock') : icon('lock-open')}</span> DM-wachtwoord</label>
          <input id="cpw-${esc(c.id)}" class="dm-input" type="password" autocomplete="new-password"
            placeholder="${wachtwoorden[c.id] ? 'Wachtwoord vervangen…' : 'Nog geen wachtwoord — instellen…'}"
            onchange="window._instCampagnePw('${escArg(c.id)}', this.value)">
          <span id="cpw-status-${esc(c.id)}" class="bericht-status hidden"></span>
        </div>
        <details class="dm-modules">
          <summary>Modules</summary>
          <!-- Een deelfunctie (de tap, het strijdperk, de adoptie) staat
               ingesprongen onder zijn dienst. Staat die dienst uit, dan valt er
               niets te kiezen: dan is er niets om een deel van te zijn. -->
          <div class="dm-modules-grid">
            ${catalogus.map(m => {
              const ouderUit = m.ouder && !modulesPer[c.id]?.[m.ouder];
              return `
              <label class="dm-module-item${m.ouder ? ' dm-module-item--deel' : ''}${ouderUit ? ' is-uit' : ''}"
                ${ouderUit ? `title="Zet eerst ${esc(catalogus.find(x => x.id === m.ouder)?.label || m.ouder)} aan"` : ''}>
                <input type="checkbox" data-campagne="${esc(c.id)}" data-module="${esc(m.id)}"
                  ${modulesPer[c.id]?.[m.id] ? 'checked' : ''}${ouderUit ? ' disabled' : ''}>
                <span>${esc(m.label)}</span>
              </label>`; }).join('')}
          </div>
          <div class="dm-form-row">
            <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._instModulesSave('${escArg(c.id)}')" title="Modules opslaan">${icon('save')} Modules opslaan</button>
            <span class="bericht-status hidden" id="modules-status-${esc(c.id)}"></span>
          </div>
        </details>
      </div>`;
  }).join('');

  const _munt = meta.currency || window._muntNamen();

  body.innerHTML = `
    <!-- Drie tabjes in plaats van één lange kolom. Alle drie de panelen worden
         getekend en de inactieve staan verborgen — niet weggelaten, want
         _instOpslaan leest de velden van het hele paneel in één keer en valt
         voor embleem, app-icoon en Naslag elders terug op een lege string. Een
         paneel dat er niet staat, wist die dus bij de eerstvolgende opslagbeurt. -->
    <div class="dm-subtab-nav">${_subtabNavHtml({
      items: _INST_SUBTABS.map(t => ({ id: t.id, label: t.label, icoon: t.icoon })),
      actief: _instSubtab,
      klik: (id) => `window.dmPanel.instSubtab('${id}')`,
    })}</div>

    <div class="dm-inst-paneel" data-sub="campagne"${_instSubtab === 'campagne' ? '' : ' hidden'}>
    ${_instSectie('campagne', 'Campagne', `
      <div class="dm-form-row">
        <label class="dm-form-label">Titel</label>
        <input id="inst-app-title" class="dm-input" value="${esc(meta.appTitle || '')}" placeholder="Campagnenaam">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Ondertitel</label>
        <input id="inst-app-subtitle" class="dm-input" value="${esc(meta.appSubtitle || '')}" placeholder="Ondertitel (optioneel)">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Embleem</label>
        <span class="dm-embleem-rij">
          <img id="inst-embleem-preview" class="dm-embleem-preview${meta.embleem ? '' : ' hidden'}" src="${esc(meta.embleem || '')}" alt="">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._instEmbleemKies()"
            title="Verschijnt op de landingspagina en in de kop">${icon('image')} Kiezen</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._instEmbleemWis()" title="Geen embleem">${icon('x')} Wissen</button>
          <input type="hidden" id="inst-embleem" value="${esc(meta.embleem || '')}">
        </span>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">App-icoon</label>
        <span class="dm-embleem-rij">
          <img id="inst-appicon-preview" class="dm-embleem-preview${meta.appIcon ? '' : ' hidden'}" src="${esc(meta.appIcon || '')}" alt="">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._instAppIconKies()"
            title="Het icoon waarmee de app op een telefoon of beginscherm belandt">${icon('image')} Kiezen</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._instAppIconWis()" title="Het meegeleverde wapen gebruiken">${icon('x')} Wissen</button>
          <input type="hidden" id="inst-appicon" value="${esc(meta.appIcon || '')}">
        </span>
      </div>
      <div class="dm-form-row">
        <label class="dm-module-item" title="grisburgh.nl toont een keuzepagina met alle campagnes die zich laten zien">
          <input type="checkbox" id="inst-in-overzicht" ${meta.inOverzicht === false ? '' : 'checked'}>
          <span>Toon deze campagne op de openingspagina</span>
        </label>
      </div>
      <!-- Waar wijst de app naartoe als een beschrijving er niet mag staan? Een
           spreuk of feature die niet in de vrije SRD zit heeft hier geen tekst;
           linken naar een plek waar hij wél staat mag wel. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-bron-link">Naslag elders</label>
        <input id="inst-bron-link" class="dm-input" type="url"
          placeholder="https://duckduckgo.com/?q={zoek}"
          value="${esc(meta.bronLink ?? '')}">
      </div>
      <!-- De opstartwizard loopt de keuzes langs die een campagne bepalen.
           Hij draait vanzelf in een verse campagne; daarna is dit de weg
           terug, want wie hem toen oversloeg weet niet meer wát hij oversloeg. -->
      <div class="dm-form-row">
        <button class="dm-btn dm-btn-ghost" onclick="window.wizard?.open()"
          title="Loop de keuzes langs die je campagne bepalen">${icon('compass')} Opstartwizard doorlopen</button>
        <!-- Dezelfde boekjes die bij elk scherm hangen, achter elkaar als één
             document — om te lezen voordat je het scherm kent, of om af te
             drukken. Hij leest jóuw teksten: wat je zelf hebt bijgeschaafd
             staat erin. -->
        <button class="dm-btn dm-btn-ghost" onclick="window._handleidingOpen?.()"
          title="Alle uitleg achter elkaar, om te lezen of af te drukken">${icon('book-open')} Handleiding openen</button>
        <!-- Wat jij zelf bedacht meenemen naar een andere campagne, of het werk
             van een andere DM inlezen. De knop stond in het Heldenboek, naast
             de hulpknop, en niemand begreep waarom juist dáár — het gaat over
             je campagne, niet over één tabblad. Hier dus, bij de campagne zelf.
             (Voor nu alleen het Heldenboek; spreuken, tafels en kaartjes zitten
             net zo goed vast in een campagne, zie docs/todo.md.) -->
        <button class="dm-btn dm-btn-ghost" onclick="window.vaardigheden?.deelVenster?.()"
          title="Je eigen classes, subclasses en feats meenemen naar een andere campagne — of die van iemand anders inlezen">${icon('arrow-up-right')} Meenemen of overnemen</button>
      </div>

      <!-- Wat je van je eigen campagne niet gebruikt. Alleen uitzetten: wat je
           mag hebben bepaalt de beheerder. De wizard verwijst hierheen, dus dit
           moet er zijn — een belofte in een boekje die nergens uitkomt is erger
           dan geen belofte. -->
      <details class="dm-uitklap">
        <summary>${icon('settings')} Onderdelen van deze campagne
          <span class="dm-uitklap-hulp" onclick="event.preventDefault();event.stopPropagation()">${helpBtn('inst_onderdelen')}</span>
        </summary>
        <div class="dm-uitklap-body" id="inst-modules">${_instModulesHtml(meta)}</div>
      </details>

      <!-- Spreukafbeeldingen uit de beheercampagne. Alleen zinvol als er iets
           te halen valt; de knop vult zichzelf in na het ophalen van de stand. -->
      <!-- Oefenmateriaal weggooien. Alleen zichtbaar als het er staat; alles
           draagt het voorvoegsel "oefen_", dus dit kan nooit iets van de DM
           zelf raken. (Geen backticks in commentaar hierbinnen: dit staat in
           een template literal en die sluit erop.) -->
      <div class="dm-form-row" id="inst-oefenweg" hidden>
        <button class="dm-btn dm-btn-ghost dm-btn-danger" onclick="window._instOefenWeg()">${icon('trash')}
          Oefenmateriaal weggooien</button>
      </div>

      <div class="dm-form-row" id="inst-spreukbeelden" hidden>
        <button class="dm-btn dm-btn-ghost" onclick="window._instSpreukbeelden()">${icon('image')}
          <span id="inst-sb-label">Beeld bij je spells overnemen</span></button>
      </div>
      <div class="dm-form-row" id="inst-hbbeelden" hidden>
        <button class="dm-btn dm-btn-ghost" onclick="window._instHbBeelden()">${icon('image')}
          <span id="inst-hb-label">Beeld in het Heldenboek overnemen</span></button>
      </div>
      <div class="dm-form-row" id="inst-hbteksten" hidden>
        <button class="dm-btn dm-btn-ghost" onclick="window._instHbTeksten()">${icon('book-open')}
          <span id="inst-hbt-label">Beschrijving in het Heldenboek overnemen</span></button>
      </div>`, window._helpBtn?.('inst_campagne') ?? '')}

    <!-- Namen voor valuta -->
    ${_instSectie('valuta', 'Namen voor valuta', `
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-munt-fl" title="De hele munt; alles rekent hierop terug">Gold piece (gp)</label>
        <input id="inst-munt-fl" class="dm-input" value="${esc(_munt.fl)}" placeholder="Gold">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-munt-kn" title="Een tiende van een gp">Silver piece (sp)</label>
        <input id="inst-munt-kn" class="dm-input" value="${esc(_munt.kn)}" placeholder="Silver">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-munt-cl" title="Een honderdste van een gp">Copper piece (cp)</label>
        <input id="inst-munt-cl" class="dm-input" value="${esc(_munt.cl)}" placeholder="Copper">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-munt-ep" title="5 sp. Heeft geen eigen plek in de beurs: wordt bij het invoeren omgerekend.">Electrum piece (ep)</label>
        <input id="inst-munt-ep" class="dm-input" value="${esc(_munt.ep || '')}" placeholder="Electrum">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-munt-pp" title="10 gp. Heeft geen eigen plek in de beurs: wordt bij het invoeren omgerekend.">Platinum piece (pp)</label>
        <input id="inst-munt-pp" class="dm-input" value="${esc(_munt.pp || '')}" placeholder="Platinum">
      </div>`, window._helpBtn?.('inst_valuta') ?? '')}

    <!-- Hoe komt een speler bij zijn HP als hij een level omhoog gaat? De PHB
         geeft twee keuzes en aan tafel bestaat er een derde: iemand gooit met
         zijn eigen dobbelsteen. Welke er aan deze tafel gelden bepaalt de DM;
         de server weigert een manier die hier uitstaat. -->
    ${_instSectie('levelup', 'Level omhoog', `
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-lu-systeem">Wanneer ga je omhoog?</label>
        <select id="inst-lu-systeem" class="dm-input"
          onchange="document.getElementById('inst-lu-nullijn').style.display = this.value === 'xp' ? '' : 'none'">
          <option value="milestone"${lu.systeem !== 'xp' ? ' selected' : ''}>Milestone — jij bepaalt wanneer</option>
          <option value="xp"${lu.systeem === 'xp' ? ' selected' : ''}>XP — de tabel bepaalt wanneer</option>
        </select>
      </div>
      <!-- Wie halverwege overstapt heeft spelers met een level maar zonder XP:
           dan staat elke balk op nul. Eén knop legt de nullijn recht. Bewust
           geen automatische migratie bij het omzetten hierboven — dat is een
           keuze van de DM, geen gevolg van een vinkje. De uitleg staat in de
           hulptekst inst_levelup, niet onder de knop. Let op: geen backticks in
           een commentaar binnen een template literal — die sluit hem. -->
      <div id="inst-lu-nullijn"${lu.systeem === 'xp' ? '' : ' style="display:none"'}>
        <div class="dm-form-row">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.dmPanel.xpNullijn(this)"
            title="Zet ieders XP op het minimum dat bij zijn huidige level hoort; wie al meer had houdt dat">Ieders XP op de nullijn zetten</button>
        </div>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Hoe komt de HP erbij?</label>
      </div>
      ${[['gemiddelde', 'Gemiddelde', 'Het vaste getal uit het boek — (die ÷ 2) + 1, plus CON.'],
         ['app',        'Gooien in de app', 'De server gooit de hit die.'],
         ['tafel',      'Zelf gooien', 'De speler gooit aan tafel en tikt zijn worp in; de server toetst en telt CON erbij.']]
        .map(([k, label, uitleg]) => `
        <div class="dm-form-row">
          <label class="dm-module-item" title="${esc(uitleg)}">
            <input type="checkbox" class="inst-lu-methode" value="${k}"
              ${(lu.methodes || []).includes(k) ? 'checked' : ''}>
            <span>${label}</span>
          </label>
        </div>`).join('')}
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-lu-standaard">Standaard</label>
        <select id="inst-lu-standaard" class="dm-input">
          ${[['gemiddelde', 'Gemiddelde'], ['app', 'Rollen in de app'], ['tafel', 'Zelf gegooid']]
            .map(([k, label]) => `<option value="${k}"${lu.standaard === k ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-lu-max">Hoogste level</label>
        <input id="inst-lu-max" class="dm-input" type="number" min="1" max="30" value="${lu.maxLevel || 20}">
      </div>
    `, window._helpBtn?.('inst_levelup') ?? '')}

    <!-- Een speler kon zijn blad al bijwerken maar zijn kaartje niet aanmaken,
         dus stond een nieuwe speler niet in de inloglijst. Nu maakt hij een
         concept met het partywachtwoord en gun jij het. Wat hier staat is wat
         je hem toestaat — niet of de app het kan. -->
    <!-- Material components: mag een speler wiens voorraad op is het
         materiaal meteen uit de beurs betalen? Uitleg in inst_materiaal. -->
    ${_instSectie('materiaal', 'Material components', `
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-mat-kasboek"${window.app?.state?.meta?.materiaal?.kasboek ? ' checked' : ''}>
          <span>Kostbaar materiaal mag uit de beurs worden afgerekend</span>
        </label>
      </div>
    `, window._helpBtn?.('inst_materiaal') ?? '')}

    ${_instSectie('personage', 'Zelf een personage maken', `
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-pm-aan"${pm.aan !== false ? ' checked' : ''}>
          <span>Spelers mogen er zelf een beginnen (met het partywachtwoord)</span>
        </label>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Hoe mogen ze hun ability scores bepalen?</label>
      </div>
      ${[['array', 'Standaardreeks', '15, 14, 13, 12, 10, 8 verdelen.'],
         ['pointbuy', 'Point buy', '27 punten, alles begint op 8.'],
         ['rollen', 'Rollen', 'Zes keer 4d6, de laagste eraf — in de app, zichtbaar.'],
         ['vrij', 'Vrij intikken', 'Zes vakjes. Voor een personage dat elders gemaakt is.']]
        .map(([k, label, uitleg]) => `
        <div class="dm-form-row">
          <label class="dm-module-item" title="${esc(uitleg)}">
            <input type="checkbox" class="inst-pm-methode" value="${k}"
              ${(pm.methodes || []).includes(k) ? 'checked' : ''}>
            <span>${label}</span>
          </label>
        </div>`).join('')}
      <!-- Dit is het level waarop de party begint: een nieuw personage start
           er, en hoger vragen kan niet. Stond hier eerst als "hoogste
           beginlevel dat ze mogen vragen" — dat is hetzelfde getal, maar
           niemand zet het om een máximum te stellen; je zet het omdat je
           campagne op level 3 begint. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-pm-max">Op welk level begint een nieuw personage</label>
        <input id="inst-pm-max" class="dm-input" type="number" min="1" max="20" value="${pm.maxLevel || 1}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-pm-rerolls">Herkansingen bij rollen</label>
        <input id="inst-pm-rerolls" class="dm-input" type="number" min="0" max="10" value="${parseInt(pm.rerolls) || 0}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-pm-kwaad"${pm.kwaadAan === true ? ' checked' : ''}>
          <span>Kwaadaardige alignments mogen gekozen worden</span>
        </label>
      </div>
      <!-- Uit welke boeken ze mogen kiezen. Niets aanvinken betekent alles —
           zo was het altijd al, dus wie niets kiest merkt er niets van. -->
      <div class="dm-form-row">
        <label class="dm-form-label">Uit welke boeken mogen ze kiezen</label>
        ${_pmBoeken.length ? `<div class="dm-modules">${_pmBoeken.map(b => `
          <label class="dm-module-item">
            <input type="checkbox" class="inst-pm-boek" value="${esc(b)}"
              ${(pm.boeken || []).includes(b) ? 'checked' : ''}>
            <span>${esc(b)}</span>
          </label>`).join('')}</div>`
          : '<p class="dm-hint">Lijst wordt opgehaald…</p>'}
        <p class="dm-hint">${(pm.boeken || []).length
          ? `${(pm.boeken || []).length} van de ${_pmBoeken.length} aangevinkt.`
          : 'Niets aangevinkt: alles mag.'}</p>
      </div>
      <!-- Een trinket is wat er onderin je zak zit als je begint. De app
           verzint er geen: je wijst een tafel van je eigen campagne aan, en
           dan rolt elke nieuwe speler daar één keer op. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-pm-trinket">Rommel in zijn zak — rol op</label>
        <select id="inst-pm-trinket" class="dm-input">
          <option value="">— niets —</option>
          ${(_tables || []).map(t => `<option value="${esc(t.id)}"${pm.trinketTafel === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
        </select>
      </div>
    `, window._helpBtn?.('inst_personage') ?? '')}

    <!-- Bastion: alleen als de module aanstaat. Een schakelaar die uitstaat
         laat niets achter, ook hier niet. -->
    ${window._moduleAan?.('bastion') ? (() => {
      const bs = { vanafLevel: 5, cadans: 7, aanbieden: true, spelersVastleggen: false,
                   eventTableId: '', aanvalStenen: 6, aanvalStenenMuren: 4, ...(meta.bastion || {}) };
      return _instSectie('bastion', 'Bastion', `
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-bs-level">Vanaf welk level</label>
        <input id="inst-bs-level" class="dm-input" type="number" min="1" max="20" value="${parseInt(bs.vanafLevel) || 5}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-bs-cadans">Nachten per Bastion Turn</label>
        <input id="inst-bs-cadans" class="dm-input" type="number" min="1" max="60" value="${parseInt(bs.cadans) || 7}">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-bs-aanbieden"${bs.aanbieden !== false ? ' checked' : ''}>
          <span>Meld het als een turn klaarstaat</span>
        </label>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-bs-spelers"${bs.spelersVastleggen === true ? ' checked' : ''}>
          <span>Spelers leggen orders zelf vast</span>
        </label>
      </div>
      <!-- De Bastion Events van de Dungeon Master's Guide leveren we niet mee:
           die tekst staat niet onder CC BY. Je wijst er een tafel van je eigen
           campagne voor aan, net als bij de rust. Uitleg in het boekje. -->
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-bs-events">Tafel voor voorvallen bij een turn</label>
        <select id="inst-bs-events" class="dm-select">
          <option value="">— Geen —</option>
          ${(_tables || []).map(t => `<option value="${esc(t.id)}"${bs.eventTableId === t.id ? ' selected' : ''}>${esc(t.name || t.id)}</option>`).join('')}
        </select>
      </div>
      <div class="dm-feature-row">
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label" for="inst-bs-stenen">Stenen bij een aanval</label>
          <input id="inst-bs-stenen" class="dm-input dm-input-sm" type="number" min="1" max="20" value="${parseInt(bs.aanvalStenen) || 6}">
        </div>
        <div class="dm-form-row" style="flex:1">
          <label class="dm-form-label" for="inst-bs-stenen-muren">… met verdedigingsmuren</label>
          <input id="inst-bs-stenen-muren" class="dm-input dm-input-sm" type="number" min="1" max="20" value="${parseInt(bs.aanvalStenenMuren) || 4}">
        </div>
      </div>
    `, window._helpBtn?.('inst_bastion') ?? '');
    })() : ''}

    <!-- Wat een speler van andermans HP ziet is smaak, geen regel: de ene DM
         houdt alles verborgen, de andere legt de cijfers op tafel. Wat er níét
         bij hoort — AC en het statblock — staat in het boekje; die lopen altijd
         via het bestiarium, ook in de stand die de cijfers wél toont. -->
    ${_instSectie('gevecht', 'In het gevecht', `
      <div class="dm-form-row">
        <label class="dm-form-label" for="inst-combat-hp">Wat zien spelers van andermans HP?</label>
        <select id="inst-combat-hp" class="dm-input">
          ${[['binair',   'Alleen of hij nog meedoet'],
             ['staat',    'Een balk en een woord (standaard)'],
             ['volledig', 'De cijfers']]
            .map(([k, label]) => `<option value="${k}"${(meta.combatHp || 'staat') === k ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-checkbox">
          <input type="checkbox" id="inst-auto-fx"${meta.tafelscherm?.autoFx ? ' checked' : ''}>
          <span>Toon visuele effecten bij schade</span>
        </label>
      </div>
    `, window._helpBtn?.('inst_gevecht') ?? '')}

    ${_instSectie('heldenboek', 'Wat spelers in het Heldenboek zien', `
      <p class="dm-hint">Laden…</p>
      <div id="inst-heldenboek-body"></div>
    `, window._helpBtn?.('inst_heldenboek') ?? '')}

    ${!magBeheren ? '' : _instSectie('fouten',
      `Wat er misging${foutenLijst.length ? ` (${foutenLijst.length})` : ''}`,
      _foutenHtml(foutenLijst))}

    ${!magBeheren ? '' : _instSectie('campagnes', 'Campagnes en modules', `
      <div class="dm-beheer-campagnes">
        ${schijf ? `<div class="campagne-schijf">
          <div class="campagne-balk campagne-balk--schijf"><span style="width:${Math.round((schijf.totaal - schijf.vrij) / schijf.totaal * 100)}%"></span></div>
          <span class="campagne-maat-tekst">${_mb(schijf.vrij)} vrij van ${_mb(schijf.totaal)} · de campagnes samen ${_mb(campaigns.reduce((n, c) => n + (stand[c.id]?.bytes?.totaal || 0), 0))}</span>
        </div>` : ''}
        <div id="dm-campagnes-inst-list">
          ${campaignItems || '<p class="dm-hint">Geen campagnes gevonden.</p>'}
        </div>
        <div class="dm-form-row">
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.campagneCreate()" title="Nieuwe campagne aanmaken">${icon('plus')} Nieuwe campagne</button>
          <!-- Een campagne aanmaken en er zelf een wachtwoord bij verzinnen is
               het oude pad; dit is het nieuwe. Hij staat ernaast en niet in
               plaats van: een campagne voor jezelf heeft geen uitnodiging nodig. -->
          <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.uitnodigen()" title="Een andere DM uitnodigen met een eenmalige link">${icon('mail')} DM uitnodigen</button>
        </div>
        ${_uitnodigingenHtml(uitnodigingenLijst)}
        <div id="campagne-create-form" style="display:none;margin-top:10px">
          <!-- Eerst de naam: het adres volgt daaruit (Veerspoort -> /veerspoort),
               zodat je geen technisch id hoeft te verzinnen. Wie een ander adres
               wil, past het daarna aan. -->
          <div class="dm-form-row">
            <label class="dm-form-label" for="campagne-new-title">Naam</label>
            <input id="campagne-new-title" class="dm-input" placeholder="Veerspoort"
              oninput="window.dmPanel.campagneAdresVolg(this.value)">
          </div>
          <div class="dm-form-row">
            <label class="dm-form-label" for="campagne-new-id">Adres</label>
            <input id="campagne-new-id" class="dm-input" placeholder="veerspoort"
              oninput="this.dataset.zelf = '1'">
          </div>
          <div class="dm-form-row">
            <label class="dm-form-label" for="campagne-new-subtitle">Ondertitel</label>
            <input id="campagne-new-subtitle" class="dm-input" placeholder="mag leeg">
          </div>
          <div class="dm-form-row">
            <label class="dm-form-label" for="campagne-new-pw">DM-wachtwoord</label>
            <input id="campagne-new-pw" class="dm-input" type="password" autocomplete="new-password"
              placeholder="minstens 8 tekens">
          </div>
          <!-- Meteen vragen: hierna ligt het vast in hoe je speelt, en het is
               één keuze die de hele level-up-kant bepaalt. Later omzetten kan
               gewoon, bij Instellingen → Level omhoog. -->
          <div class="dm-form-row" style="margin-top:6px">
            <label class="dm-form-label" for="campagne-new-systeem">Level omhoog</label>
            <select id="campagne-new-systeem" class="dm-input">
              <option value="milestone" selected>Milestone — jij bepaalt wanneer</option>
              <option value="xp">XP — de tabel bepaalt wanneer</option>
            </select>
          </div>
          <div class="dm-feature-row" style="gap:8px;margin-top:6px;flex-wrap:wrap">
            <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.campagneSubmit()">${icon('check')} Aanmaken</button>
            <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="document.getElementById('campagne-create-form').style.display='none'">${icon('x')} Annuleren</button>
          </div>
          <div id="campagne-create-error" style="color:#c44;font-size:.85em;margin-top:6px"></div>
        </div>
      </div>`, window._helpBtn?.('inst_campagnes') ?? '')}

    </div>

    <div class="dm-inst-paneel" data-sub="partys"${_instSubtab === 'partys' ? '' : ' hidden'}>
    <!-- Party's. De knop zit in de summary; stopPropagation houdt de sectie
         open, want een klik ergens in een summary klapt hem anders dicht. -->
    ${_instSectie('partys', 'Party\'s', `
      <div id="inst-groepen-list" class="dm-inst-groepen">
        ${groupItems || '<p class="dm-hint">Nog geen party\'s.</p>'}
      </div>`,
      `<button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="event.stopPropagation();window._instGroepCreate()" title="Nieuwe party aanmaken">${icon('plus')} Party toevoegen</button>
       ${window._helpBtn?.('inst_partys') ?? ''}`)}

    </div>

    <div class="dm-inst-paneel" data-sub="beheer"${_instSubtab === 'beheer' ? '' : ' hidden'}>
    <!-- Beheer: alles wat over toegang en dit scherm gaat -->
    ${_instSectie('beheer', 'Jouw wachtwoord', `
      <div class="dm-subgroep-label">Jouw eigen wachtwoord</div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="dm-pw-nieuw"
          title="Geldt alleen voor deze campagne. Wordt versleuteld opgeslagen, zodat het niet leesbaar in een backup terechtkomt.">DM-wachtwoord</label>
        <div class="dm-munt-rij">
          <input id="dm-pw-nieuw" class="dm-input dm-pw-veld" type="password"
            placeholder="Nieuw wachtwoord (min. 8 tekens)…" autocomplete="new-password">
          <input id="dm-pw-herhaal" class="dm-input dm-pw-veld" type="password"
            placeholder="Herhaal…" autocomplete="new-password"
            title="Twee keer intikken, want met een typefout hierin sluit je jezelf buiten.">
          <button type="button" class="dm-btn dm-btn-primary dm-btn-sm" onclick="window._dmWachtwoordBewaar()">${icon('lock')} Wachtwoord wijzigen</button>
          <span id="dm-pw-melding" class="bericht-status hidden"></span>
        </div>
      </div>`, window._helpBtn?.('inst_beheer') ?? '')}

    <!-- Muziek uit Spotify: Grisburgh speelt zelf niets af, het drukt op play.
         Waar dat geluid uitkomt kiest de DM hier. -->
    ${_instSectie('spotify', 'Spotify', `
      <div id="inst-spotify">
        <p class="dm-hint">Laden…</p>
      </div>`, window._helpBtn?.('hulp_muziek') ?? '')}

    <!-- Export & backup -->
    ${_instSectie('export', 'Export &amp; backup', `
      <!-- De snapshot stond hier ook: een klikbare mini-app met de stand van de
           campagne, uit de tijd dat de app niet altijd draaide. Eruit op 14 okt
           2026; het campagneboek is iets anders en blijft. -->
      <div class="dm-feature-row dm-knoprij">
        <a href="/api/export/campagneboek" download class="dm-btn dm-btn-sm dm-btn-ghost"
          title="Narratief document van de campagne">${icon('book-open')} Campagneboek</a>
        <a href="/api/party/sheets" target="_blank" rel="noopener" class="dm-btn dm-btn-sm dm-btn-ghost"
          title="Character sheets van de actieve party — printen of als pdf bewaren">${icon('scroll-text')} Character sheets</a>
      </div>

      <!-- Naar binnen, en daarmee staat in- en uitgaand eindelijk bij elkaar.
           Dit zat in het tabblad Delen → Export, en dat tabblad had geen knop in
           de zijbalk — deze twee waren dus nergens te bereiken. -->
      <div class="dm-subgroep-label" style="margin-top:14px">Importeren vanuit Obsidian</div>
      <p class="dm-hint" style="margin-top:0">Vul een sjabloon in met het YAML-blok bovenaan, en lees het hier weer in.
      Elk bestand wordt een kaartje op basis van het <code>type</code>-veld.</p>
      <div class="dm-feature-row dm-knoprij">
        ${['Personage','Locatie','Organisatie','Voorwerp','Document'].map(t =>
          `<a class="dm-btn dm-btn-sm dm-btn-ghost" href="/obsidian-templates/${t}.md" download="${t}.md">${icon('download')} ${esc(t)}</a>`
        ).join('')}
      </div>
      <div class="dm-feature-row" style="margin-top:6px">
        <input type="file" id="import-md-input" accept=".md" multiple style="display:none"
          onchange="window.dmPanel.importObsidian(this.files)">
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="document.getElementById('import-md-input').click()">
          ${icon('folder-open')} Markdown-bestanden inlezen…</button>
      </div>
      <div id="import-md-results" class="import-md-results hidden"></div>`,
      window._helpBtn?.('inst_export') ?? '')}
    </div>

    ${_bewaarMerk('instellingen')}
  `;

  _spotifyInstellingen();

  // Enter in een veld is klaar met dat veld: het verlaten bewaart het.
  if (!body._enterGebonden) {
    body.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
      e.preventDefault();
      if (e.target.classList.contains('dm-pw-veld')) window._dmWachtwoordBewaar(); else e.target.blur();
    });
    body._enterGebonden = true;
  }

  // Onthouden wat de DM dichtklapt. Eén handler op het paneel in plaats van
  // één per sectie: 'toggle' bubbelt niet, dus vangen we hem in de capture-fase.
  if (!body._sectiesGebonden) {
    body.addEventListener('toggle', (e) => {
      const det = e.target.closest?.('.dm-inst-sectie');
      if (!det) return;
      const key = det.dataset.sectie;
      if (det.open) _instDicht.delete(key); else _instDicht.add(key);
      try { localStorage.setItem(_INST_DICHT_KEY, JSON.stringify([..._instDicht])); } catch { /* privémodus */ }
    }, true);
    body._sectiesGebonden = true;
  }

  // De beurs heeft zijn eigen render; de wereld-instellingen zijn verhuisd naar
  // Diensten → Toegang, waar ze thuishoren.
  _dmWachtwoordStatus();
  // De knop voor de spreukafbeeldingen weet pas of hij nodig is als hij de
  // stand heeft opgehaald; tot dan staat hij verborgen.
  window._instSpreukbeeldenStand?.();
  // De boekenlijst komt uit de progressie en wordt één keer opgehaald; staat
  // hij er nog niet, dan tekent het paneel zichzelf daarna opnieuw.
  if (!_pmBoeken.length) {
    api.progBoeken().then(r => {
      const nieuw = r?.boeken || [];
      if (!nieuw.length) return;
      _pmBoeken = nieuw;
      if (document.getElementById('inst-pm-max')) _renderInstellingen();
    }).catch(() => { /* dan blijft de lijst leeg en mag alles */ });
  }
  window._instHbBeeldenStand?.();
  window._instHbTekstenStand?.();
  _instHeldenboekVullen();
  window._instOefenStand?.();

  // Terug naar waar de DM stond. Na de frame waarin de browser de nieuwe
  // inhoud heeft opgemeten, anders is de bak nog te kort om zo ver te scrollen.
  if (_scrollWas) requestAnimationFrame(() => {
    const bak = _instScrollBak();
    if (bak) bak.scrollTop = _scrollWas;
  });
};

// Eén knop voor alles wat niet vanzelf bewaart. Party's en hun wachtwoorden
// slaan zichzelf op zodra je ze wijzigt; die zitten hier bewust niet in.
// ── Spotify-instellingen ─────────────────────────────────────────────────────
// Drie dingen: koppelen (eenmalig), waar de muziek uit moet komen, en hoe hard.
// De client-id vult de DM zelf in — die hoort bij zíjn Spotify-app, niet bij
// onze code, en hij is niet geheim (PKCE kent geen client secret).
function _spotifyRedirect() {
  // Precies dit adres moet in het Spotify-dashboard staan. Geen querystring,
  // geen slash op het eind: Spotify vergelijkt letterlijk.
  return (location.origin + location.pathname).replace(/\/$/, '');
}

async function _spotifyInstellingen() {
  const host = document.getElementById('inst-spotify');
  if (!host) return;
  let st = null;
  try { st = await api.spotifyStatus(); } catch { host.innerHTML = '<p class="dm-hint">Kon de Spotify-status niet ophalen.</p>'; return; }

  const redirect = _spotifyRedirect();
  host.innerHTML = `
    <div class="dm-form-row">
      <label class="dm-form-label" for="inst-spotify-client">Client-id</label>
      <input id="inst-spotify-client" class="dm-input" value="${esc(st.clientId)}"
        placeholder="32 tekens uit developer.spotify.com" style="max-width:340px">
    </div>
    <div class="dm-form-row">
      <label class="dm-form-label">Redirect-URI</label>
      <code class="dm-code" title="Dit adres hoort in je Spotify-app te staan; zie de uitleg in het boekje">${esc(redirect)}</code>
    </div>
    <div class="dm-feature-row dm-knoprij">
      ${st.gekoppeld
        ? `<span class="dm-spotify-aan">${icon('check-circle')} Gekoppeld${st.naam ? ` als <b>${esc(st.naam)}</b>` : ''}</span>
           <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.spotifyOntkoppel()">${icon('x')} Ontkoppelen</button>`
        : `<button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window.dmPanel.spotifyKoppel()">${icon('play')} Koppelen met Spotify</button>`}
    </div>
    ${st.gekoppeld && st.premium === false
      ? `<p class="dm-hint" style="color:#8b2a2a">Dit account heeft geen Premium. Afspelen op afstand werkt daar niet mee — Spotify weigert het.</p>` : ''}
    <div class="dm-form-row">
      <label class="dm-form-label">Geluid uit</label>
      <div class="dm-knoprij">
        <button class="dm-btn dm-btn-sm${st.doel !== 'tafel' ? ' dm-btn-primary' : ' dm-btn-ghost'}"
          onclick="window.dmPanel.spotifyDoel('dm')" title="Het apparaat waarop jij Spotify hebt draaien">${icon('monitor')} Mijn eigen apparaat</button>
        <button class="dm-btn dm-btn-sm${st.doel === 'tafel' ? ' dm-btn-primary' : ' dm-btn-ghost'}"
          onclick="window.dmPanel.spotifyDoel('tafel')" title="Het tafelscherm meldt zich aan als Spotify-speler">${icon('monitor')} Het tafelscherm</button>
      </div>
    </div>
    ${st.doel === 'tafel'
      ? `<p class="dm-hint">${st.tafelKlaar
          ? 'Het tafelscherm heeft zich gemeld en is klaar om te spelen.'
          : 'Het tafelscherm meldt zich zodra het geopend is en de koppeling staat. Het moet wel geluid mógen maken: tik er één keer op.'}</p>`
      : `<div class="dm-form-row">
          <label class="dm-form-label" for="inst-spotify-apparaat">Vast apparaat</label>
          <!-- Select en knop in één rij: los in een .dm-form-row rekt een knop
               over de volle breedte uit. -->
          <div class="dm-knoprij" style="align-items:center">
            <select id="inst-spotify-apparaat" class="dm-input" style="max-width:280px"
              onchange="window.dmPanel.spotifyApparaatKies(this)">
              <option value="">— wat op dat moment actief is —</option>
              ${st.apparaatId ? `<option value="${esc(st.apparaatId)}" selected>${esc(st.apparaatNaam || st.apparaatId)}</option>` : ''}
            </select>
            <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window.dmPanel.spotifyApparaten()"
              title="Lijst met apparaten ophalen">${icon('refresh-cw')}</button>
          </div>
        </div>`}
    <div class="dm-form-row">
      <label class="dm-form-label" for="inst-spotify-volume">Volume</label>
      <input id="inst-spotify-volume" class="dm-input dm-input-sm" type="number" min="0" max="100" style="width:90px"
        value="${st.volume ?? ''}" placeholder="—" onchange="window.dmPanel.spotifyVolume(this.value)">
    </div>`;

  document.getElementById('inst-spotify-client')?.addEventListener('change', async (e) => {
    try { await api.spotifyMeta({ clientId: e.target.value.trim() }); } catch { /* melding volgt bij koppelen */ }
  });
}

// Eén blad, vijf routes: elk deel gaat apart, en alleen als er in dat deel iets veranderde.
_bewaar.registreer('instellingen', {
  lees() {
    const el = (id) => document.getElementById(id);
    const tekst = (id) => el(id)?.value.trim();
    if (!el('inst-app-title')) return null;
    const luMethodes = [...document.querySelectorAll('.inst-lu-methode')].filter(c => c.checked).map(c => c.value);
    const luStd = el('inst-lu-standaard')?.value;
    const pmMethodes = [...document.querySelectorAll('.inst-pm-methode')].filter(c => c.checked).map(c => c.value);
    return {
      app: {
        appTitle:    tekst('inst-app-title'),
        appSubtitle: tekst('inst-app-subtitle'),
        embleem:     el('inst-embleem')?.value || '',
        appIcon:     el('inst-appicon')?.value || '',
        inOverzicht: el('inst-in-overzicht')?.checked !== false,
        bronLink:    tekst('inst-bron-link') ?? '',
        combatHp:    el('inst-combat-hp')?.value || 'staat',
        autoFx:      !!el('inst-auto-fx')?.checked,
        currency: { fl: tekst('inst-munt-fl'), kn: tekst('inst-munt-kn'), cl: tekst('inst-munt-cl'), ep: tekst('inst-munt-ep'), pp: tekst('inst-munt-pp') },
      },
      // Eigen route, want de server bewaakt de combinatie: minstens één manier aan, en de
      // standaard moet daartussen zitten.
      levelup: {
        methodes: luMethodes, standaard: luMethodes.includes(luStd) ? luStd : luMethodes[0],
        maxLevel: parseInt(el('inst-lu-max')?.value) || 20,
        systeem: el('inst-lu-systeem')?.value || 'milestone',
      },
      // Een paneel dat niet getekend is mag de stand niet stil op "uit" zetten.
      ...(el('inst-mat-kasboek') ? { materiaal: { kasboek: !!el('inst-mat-kasboek').checked } } : {}),
      // Geen enkele manier aangevinkt is "geen voorkeur", dus dan mag alles.
      personage: {
        aan: !!el('inst-pm-aan')?.checked,
        methodes: pmMethodes.length ? pmMethodes : ['array', 'pointbuy', 'rollen', 'vrij'],
        maxLevel: parseInt(el('inst-pm-max')?.value) || 1,
        trinketTafel: el('inst-pm-trinket')?.value || '',
        rerolls: parseInt(el('inst-pm-rerolls')?.value) || 0,
        kwaadAan: !!el('inst-pm-kwaad')?.checked,
        boeken: [...document.querySelectorAll('.inst-pm-boek')].filter(i => i.checked).map(i => i.value),
      },
      ...(el('inst-bs-level') ? { bastion: {
        vanafLevel: parseInt(el('inst-bs-level').value) || 5,
        cadans: parseInt(el('inst-bs-cadans')?.value) || 7,
        aanbieden: !!el('inst-bs-aanbieden')?.checked,
        spelersVastleggen: !!el('inst-bs-spelers')?.checked,
        eventTableId: el('inst-bs-events')?.value || '',
        aanvalStenen: parseInt(el('inst-bs-stenen')?.value) || 6,
        aanvalStenenMuren: parseInt(el('inst-bs-stenen-muren')?.value) || 4,
      } } : {}),
    };
  },
  async stuur(nu, was) {
    const anders = (k) => nu[k] && JSON.stringify(nu[k]) !== JSON.stringify(was[k]);
    if (anders('app'))       await api.saveAppMeta(nu.app);
    if (anders('materiaal')) await api.put('/meta/materiaal', nu.materiaal);
    if (anders('personage')) await api.savePersonageMaken(nu.personage);
    if (anders('bastion'))   await api.put('/meta/bastion', nu.bastion);
    // Als laatste: dit is de enige die kan weigeren, en dan is de rest al binnen.
    if (anders('levelup')) {
      if (!nu.levelup.methodes.length) throw new Error('kies minstens één manier om HP te bepalen');
      await api.put('/meta/levelup', nu.levelup);
    }
    await _bewaarMeta();
    window._currency = window.app?.state?.meta?.currency;
  },
});

// Het wachtwoord houdt zijn eigen knop: je typt het twee keer, en een half getypt wachtwoord
// mag nooit vanzelf ingaan. Met een typefout sluit je jezelf buiten je eigen campagne.
window._dmWachtwoordBewaar = async () => {
  const veld = document.getElementById('dm-pw-nieuw'), herhaal = document.getElementById('dm-pw-herhaal');
  const melding = document.getElementById('dm-pw-melding');
  const zeg = (tekst, ok) => {
    if (!melding) return;
    melding.textContent = tekst;
    melding.className = `bericht-status bericht-status--${ok ? 'ok' : 'err'}`;
    if (ok) setTimeout(() => melding.classList.add('hidden'), 3000);
  };
  if (!veld?.value) { zeg('Vul een nieuw wachtwoord in', false); veld?.focus(); return; }
  if (veld.value !== (herhaal?.value || '')) { zeg('De twee velden verschillen', false); herhaal?.focus(); return; }
  try {
    await api.dmWachtwoordZet(veld.value);
    veld.value = ''; if (herhaal) herhaal.value = '';
    zeg('Wachtwoord gewijzigd', true);
    _dmWachtwoordStatus();
  } catch (e) { zeg(e.message, false); }
};

// Het embleem staat op de landingspagina en in de kop. Het is een gewoon
// mediabestand, dus de picker doet het werk; we bewaren het pad.
window._instEmbleemKies = () => {
  window.mediaPicker.open({
    type: 'afbeelding',
    suggestedName: 'embleem',
    onSelect: (fileId) => {
      const pad = api.fileUrl(fileId);
      document.getElementById('inst-embleem').value = pad;
      _bewaarRaak('instellingen');
      const img = document.getElementById('inst-embleem-preview');
      if (img) { img.src = pad; img.classList.remove('hidden'); }
    },
  });
};

window._instAppIconKies = () => {
  window.mediaPicker.open({
    type: 'afbeelding',
    suggestedName: 'app-icoon',
    onSelect: (fileId) => {
      const pad = api.fileUrl(fileId);
      document.getElementById('inst-appicon').value = pad;
      _bewaarRaak('instellingen');
      const img = document.getElementById('inst-appicon-preview');
      if (img) { img.src = pad; img.classList.remove('hidden'); }
    },
  });
};

window._instAppIconWis = () => {
  document.getElementById('inst-appicon').value = '';
  _bewaarRaak('instellingen');
  document.getElementById('inst-appicon-preview')?.classList.add('hidden');
};

window._instEmbleemWis = () => {
  document.getElementById('inst-embleem').value = '';
  _bewaarRaak('instellingen');
  document.getElementById('inst-embleem-preview')?.classList.add('hidden');
};

// Bewust géén hertekening van het hele paneel: dat klapte de uitklap dicht en
// gooide je naar boven, zonder dat je zag of het gelukt was. Alleen de regel
// zelf praat terug.
window._instCampagnePw = async (campagneId, wachtwoord) => {
  if (!wachtwoord) return;
  const veld   = document.getElementById(`cpw-${campagneId}`);
  const status = document.getElementById(`cpw-status-${campagneId}`);
  const melden = (tekst, ok) => {
    if (!status) return;
    status.textContent = tekst;
    status.className = `bericht-status bericht-status--${ok ? 'ok' : 'err'}`;
    status.classList.remove('hidden');
    if (ok) setTimeout(() => status.classList.add('hidden'), 3000);
  };
  try {
    await api.setCampaignDmPw(campagneId, wachtwoord);
    if (veld) { veld.value = ''; veld.placeholder = 'Wachtwoord vervangen…'; }
    const slot = document.getElementById(`cpw-slot-${campagneId}`);
    if (slot) slot.innerHTML = icon('lock');
    melden('✓ Wachtwoord ingesteld', true);
  } catch (err) {
    melden(err.message || 'Instellen mislukt', false);
    veld?.focus();
  }
};

window._instModulesSave = async (campagneId) => {
  const modules = {};
  document.querySelectorAll(`input[data-campagne="${campagneId}"][data-module]`)
    .forEach(cb => { modules[cb.dataset.module] = cb.checked; });
  const status = document.getElementById(`modules-status-${campagneId}`);
  try {
    await api.setCampaignModules(campagneId, modules);
    // Gaat het over de campagne waar je zelf in zit, dan verandert je eigen
    // scherm mee — anders zie je een tab die er niet meer hoort te zijn.
    if (campagneId === huidigeCampagne()) return window.location.reload();
    if (status) { status.textContent = '✓ Opgeslagen'; status.className = 'bericht-status bericht-status--ok'; status.classList.remove('hidden'); }
    setTimeout(() => status?.classList.add('hidden'), 2500);
  } catch (err) {
    if (status) { status.textContent = 'Fout: ' + err.message; status.className = 'bericht-status bericht-status--err'; status.classList.remove('hidden'); }
  }
};

window._instGroepCreate = async () => {
  const naam = prompt('Naam van de nieuwe party:');
  if (!naam?.trim()) return;
  try {
    await api.createGroup(naam.trim());
    _renderInstellingen();
  } catch (err) { alert('Aanmaken mislukt: ' + err.message); }
};

window._instGroepRename = async (id, naam) => {
  const nieuw = naam?.trim();
  if (!nieuw) return;
  try {
    await api.updateGroup(id, nieuw);
    // De naam staat ook op de regel in de lijst eronder en in de venstertitel.
    // Hertekenen van het kaartje zou het veld onder je handen vervangen terwijl
    // je er net in typte, dus alleen de lijst en de titel lopen mee.
    _renderInstellingen();
    const titel = document.querySelector('.modal-title, .modal-titel');
    if (titel && document.getElementById('dm-party-kaart')) titel.textContent = nieuw;
  } catch (err) { alert('Hernoemen mislukt: ' + err.message); }
};

window._instGroepSetPw = async (id, pw) => {
  try {
    const r = await api.setGroupPassword(id, pw.trim());
    const veld = document.getElementById(`dm-party-pw-${id}`);
    if (veld) { veld.value = ''; veld.placeholder = pw.trim() ? 'Wachtwoord wijzigen…' : 'Wachtwoord instellen…'; }
    // Zelfde bevestiging als bij het DM-wachtwoord: zonder melding weet je niet
    // of er iets gebeurd is — het veld leegt zichzelf immers ook bij een fout.
    _showToast(`${icon('check')} ${pw.trim() ? 'Partywachtwoord opgeslagen' : 'Partywachtwoord verwijderd'}`);
    // Het slotje op de regel in de lijst hoort mee te bewegen.
    _renderInstellingen();
    return r;
  } catch (err) { alert('Wachtwoord instellen mislukt: ' + err.message); }
};

// Een party is meer dan een naam: alles wat zíj weet en bezit hangt eraan.
// Daarom staat in de vraag wat er precies verdwijnt — "weet je het zeker?"
// zonder inhoud is geen waarschuwing.
window._instGroepDelete = async (id, naam = '', leden = 0) => {
  const regels = [
    `Party "${naam || id}" verwijderen?`,
    '',
    'Hiermee verdwijnt wat déze party had:',
    '· wie welk voorwerpkaartje bezit',
    '· welke geheimen, documenten en facties al onthuld waren',
    '· haar wachtwoord, gedeelde beurs en dienstentoegang',
    '',
    leden
      ? `${leden} ${leden === 1 ? 'personage blijft' : 'personages blijven'} bestaan, maar ${leden === 1 ? 'hoort' : 'horen'} daarna bij geen enkele party meer.`
      : 'Er hangen geen personages aan deze party.',
    '',
    'Dit kan niet ongedaan worden gemaakt.',
  ];
  if (!confirm(regels.join('\n'))) return;
  try {
    await api.deleteGroup(id);
    _renderInstellingen();
  } catch (err) { alert('Verwijderen mislukt: ' + err.message); }
};
