/**
 * render-spreuken.js — Archief-tab "Spreuken": een doorzoekbare spreukenbibliotheek.
 *
 * Read-only browser over de lokale spreukenbron (`spells-2024.json`, of
 * `hp-spells.json` voor wands-wizards). Kaartjes tonen naam, niveau, school +
 * kernstats (casting time, range, components, duration) en de door de DM ingestelde
 * spreukafbeelding (met focuspunt) indien aanwezig. Klik → volledig detail.
 * De DM kan een afbeelding kiezen (mediabibliotheek) en het focuspunt instellen.
 *
 * Kaartjes hergebruiken de `.entity-card`-opmaak; de schoolkleuren komen overeen
 * met die van het spreukenboek (_SB_SCHOOLS in app.js).
 */

import { api } from './api.js?v=334';

const esc  = s => window.app?.esc?.(s) ?? String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const icon = (...a) => window.icon(...a);
const isDM = () => !!window.app?.isDM?.();
const isPlayer = () => window.app?.state?.role === 'player' && !!window.app?.state?.characterId;
const annot = html => (window.glossary?.annotate?.(html) ?? html);

// Schoolkleuren + -icoon — gelijk aan _SB_SCHOOLS in het spreukenboek (app.js).
const _SCHOOLS = {
  abjuration:    { c1: '#0c2248', c2: '#1e4a8a', icon: 'shield'     },
  conjuration:   { c1: '#0a3020', c2: '#1a6a50', icon: 'sparkles'   },
  divination:    { c1: '#200c4e', c2: '#5a2e8a', icon: 'eye'        },
  enchantment:   { c1: '#4a082e', c2: '#962058', icon: 'heart'      },
  evocation:     { c1: '#4a1000', c2: '#a03810', icon: 'zap'        },
  illusion:      { c1: '#150848', c2: '#441892', icon: 'moon'       },
  necromancy:    { c1: '#040c06', c2: '#142e14', icon: 'skull'      },
  transmutation: { c1: '#301800', c2: '#7a4a08', icon: 'refresh-cw' },
};
const _SCHOOL_DEFAULT = { c1: '#3a2a55', c2: '#5a3a8c', icon: 'sparkles' };
function _schoolCol(school) { return _SCHOOLS[(school || '').toLowerCase()] || _SCHOOL_DEFAULT; }

// Klassekleuren voor de pills.
const _CLASS_COL = {
  Artificer: '#9a6a2a', Bard: '#a8327a', Cleric: '#b8860b', Druid: '#3a7a30',
  Paladin: '#c0a020', Ranger: '#4a7a3a', Sorcerer: '#b03020', Warlock: '#6a3a9a',
  Wizard: '#2a5a8a', Fighter: '#7a3020', Barbarian: '#8a3a10', Monk: '#2a7a6a', Rogue: '#444',
};

let _all       = null;      // null = nog niet geladen
let _container = null;
let _filters   = { q: '', van: null, tot: null, klasse: null, school: null, ritual: false, concentratie: false, mijnKlasse: true };
let _classes   = [];
let _scholenOpen = false;    // staat de schoolrij uitgeklapt?
let _myBook    = new Set(); // index-set van de spreuken in het eigen spreukenboek (speler)
let _verzoeken = [];        // openstaande spreukverzoeken: eigen (speler) of alle party's (DM)
let _myClasses = [];        // genormaliseerde EN-klassenamen van de speler
let _isCaster  = false;     // heeft de speler een klasse met spreuken?

// Matcht een spreuk op een (genormaliseerde) klassenaam; valt terug op eigen check.
function _matchClass(s, cEN) {
  return window.app?.spellMatchesClass?.(s, cEN)
    ?? _classNames(s).some(n => n.toLowerCase() === String(cEN).toLowerCase());
}

function _isHp() { return window.app?.state?.meta?.spellSource === 'wands-wizards'; }
function _focusMap() { return window.app?.state?.meta?.spellImageFocus || {}; }

async function _load() {
  if (_all) return _all;
  const url = _isHp() ? '/api/bron/hp-spells' : '/api/bron/spells-2024';
  const lees = async (u) => {
    try {
      const d = await fetch(u).then(r => r.json());
      return (d.results || d.spells || (Array.isArray(d) ? d : [])).filter(Boolean);
    } catch { return []; }
  };
  // De aanvullende lijst (Silvery Barbs, Tasha's Caustic Brew, …) hing alleen aan
  // de spreukenkiezer van de speler; in dit naslagwerk bestonden ze niet. Twee
  // plekken die iets anders "alle spreuken" noemen is er één te veel.
  const [basis, extra, eigenData] = await Promise.all([
    lees(url),
    _isHp() ? [] : lees('/api/bron/extra-spells'),
    // Wat deze campagne zelf verzon — plus de klassenlijst waar de editor uit kiest.
    fetch('/api/spreuken/eigen').then(r => r.json()).catch(() => ({})),
  ]);
  const eigen = eigenData?.results || [];
  if (Array.isArray(eigenData?.klassen) && eigenData.klassen.length) _EIG_KLASSEN = eigenData.klassen;
  // En de metgezellen waaruit een eigen spreuk mag kiezen. Alleen de DM krijgt
  // ze mee — een speler heeft hier niets te kiezen.
  if (Array.isArray(eigenData?.oproepbaar)) _EIG_OPROEPBAAR = eigenData.oproepbaar;
  const gezien = new Set(basis.map(s => s.index));
  // Alleen echte spreuken uit de bron: niet-spell-entries (magische voorwerpen)
  // hebben daar een lege school. Bij een eigen spreuk geldt die zeef níét — de
  // DM heeft hem zelf aangemaakt, en alleen de naam is verplicht; met de zeef
  // verdween een spreuk zonder school stilzwijgend uit de bibliotheek.
  _all = [
    ...basis.filter(s => _school(s)),
    ...extra.filter(s => !gezien.has(s.index) && _school(s)),
    ...eigen,
  ];
  const set = new Set();
  for (const s of _all) for (const c of _classNames(s)) set.add(c);
  _classes = [...set].sort();
  return _all;
}

// ── Helpers (defensief: alles → string) ──
const _str = v => Array.isArray(v) ? v.filter(x => typeof x !== 'object').join('\n\n')
  : (v && typeof v === 'object' ? '' : (v ?? ''));
const _levelLabel = lv => (Number(lv) === 0) ? 'Cantrip' : `Level ${lv}`;
const _levelShort = lv => (Number(lv) === 0) ? 'C' : String(lv);
function _school(s)     { return (s?.school?.name || (typeof s?.school === 'string' ? s.school : '') || '').trim(); }
function _classNames(s) { return (s.classes || []).map(c => c.name || c).filter(Boolean); }
// Van een spreuk uit een nieuwer boek hebben we geen tekst, wel een samenvatting in
// eigen woorden (`kort`). Schreef de DM zelf iets, dan wint dat en vervalt deze.
export function kortHtml(s) {
  if (!s?.kort || _desc(s)) return '';
  const p = (t) => annot(esc(t));
  return `<div class="spreuk-kort"><span class="spreuk-kort-kop">In het kort</span><p>${p(s.kort)}</p>${
    s.kort_hoger ? `<p><b>Op een hoger slot:</b> ${p(s.kort_hoger)}</p>` : ''}</div>`;
}
function _desc(s)       { return _str(s.desc); }
function _higher(s)     { return _str(s.higher_level); }
function _components(s) {
  const c = (s.components || []).filter(x => typeof x === 'string').join(', ');
  return c + (s.material ? ` (${_str(s.material)})` : '');
}
// Componenten met lexicon-tooltips op V/S/M (alleen voor de detailweergave → HTML).
const _COMP_TIP = {
  V: 'Verbal (V): you must be able to speak to cast the spell.',
  S: 'Somatic (S): you must have a free hand to perform the spell’s gestures.',
  M: 'Material (M): you need the listed materials (or a component pouch / spellcasting focus) to cast the spell.',
};
function _componentsHtml(s) {
  const parts = (s.components || []).filter(x => typeof x === 'string').map(c => {
    const tip = _COMP_TIP[c.toUpperCase().trim()];
    return tip ? `<span class="sb-gloss" data-tip="${esc(tip)}">${esc(c)}</span>` : esc(c);
  });
  let html = parts.join(', ');
  if (s.material) html += ` (${esc(_str(s.material))})`;
  return html;
}
function _imgUrl(s)     { return `/api/files/spell-img-${s.index}`; }
function _focus(s)      { return _focusMap()[s.index] || ''; }

// ── Zoeken ──────────────────────────────────────────────────────────────────
// Deed een kale `name.includes(q)`: geen diakrieten, geen tweede woord, en niet
// in de school of de tekst. Bij 517 spreuken leverde "necromancy" of "fire
// damage" dus niets op. Dit zijn dezelfde drie bakken en dezelfde scores als op
// de kaartjes-tabbladen (`_searchScore` in render-campagne.js): hoe korter het
// woord, hoe strenger — één letter kijkt alleen naar het begin van de naam.
const _norm = s => window._normSearch?.(s) ?? String(s ?? '').toLowerCase();

function _hooibergen(s) {
  return {
    name: _norm(s.name),
    meta: _norm([_school(s), _levelLabel(s.level), ..._classNames(s),
                 _str(s.casting_time), _str(s.range), _str(s.duration), _components(s),
                 s.boek || '', s.ritual ? 'ritual' : '', s.concentration ? 'concentration' : ''].join(' ')),
    rest: _norm([_desc(s), _higher(s), s.kort, s.kort_hoger].join(' ')),
  };
}

function _score(s, tokens) {
  const h = _hooibergen(s);
  let totaal = 0;
  for (const t of tokens) {
    let best = 0;
    if (h.name === t) best = 1000;
    else if (h.name.startsWith(t)) best = 600;
    else if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(h.name)) best = 400;
    else if (t.length >= 2 && h.name.includes(t)) best = 250;
    else if (t.length >= 2 && h.meta.includes(t)) best = 120;
    else if (t.length >= 3 && h.rest.includes(t))  best = 60;
    if (best === 0) return -1;                 // dit woord komt nergens voor
    totaal += best;
  }
  return totaal;
}

function _filtered() {
  const tokens  = window._searchTokens?.(_filters.q) || [];
  const useMine = isPlayer() && _isCaster && _filters.mijnKlasse && _myClasses.length > 0;
  const scores  = new Map();
  const lijst = (_all || []).filter(s => {
    if (tokens.length) {
      const sc = _score(s, tokens);
      if (sc < 0) return false;
      scores.set(s.index, sc);
    }
    const _lvl = Number(s.level) || 0;
    if (_filters.van !== null && _lvl < _filters.van) return false;
    if (_filters.tot !== null && _lvl > _filters.tot) return false;
    if (_filters.school && _school(s) !== _filters.school) return false;
    if (_filters.ritual       && !s.ritual)        return false;
    if (_filters.concentratie && !s.concentration) return false;
    if (useMine) {
      if (!_myClasses.some(cEN => _matchClass(s, cEN))) return false;
    } else if (_filters.klasse && !_classNames(s).some(n => n === _filters.klasse)) {
      return false;
    }
    return true;
  });
  // Zoek je, dan bepaalt de relevantie de volgorde (anders staat een spreuk die
  // je naam alleen in zijn tekst noemt vóór de spreuk zelf); anders op niveau.
  return tokens.length
    ? lijst.sort((a, b) => (scores.get(b.index) - scores.get(a.index))
        || (a.level - b.level) || String(a.name).localeCompare(b.name))
    : lijst.sort((a, b) => (a.level - b.level) || String(a.name).localeCompare(b.name));
}

// ── Eén kaartje ──
// Een statcel is smal; "S, M (a melee weapon worth 1+ SP)" past er nooit in.
// Afkappen mag, maar dan hoort de hele tekst wel in de tooltip te staan.
function _statCell(label, val) {
  const v = String(val ?? '').trim();
  return v
    ? `<div class="spreuk-stat"><span class="spreuk-stat-lbl">${esc(label)}</span><span class="spreuk-stat-val" title="${esc(v)}">${esc(v)}</span></div>` : '';
}
function _card(s) {
  const school = _school(s);
  const col    = _schoolCol(school);
  const focus  = _focus(s);
  // Staat de tekst er niet (geen SRD, geen eigen tekst), dan hoeft de kijker daar
  // niet eerst de spreuk voor te openen: de verwijzing staat op het kaartje zelf
  // en gaat in een nieuw tabblad open.
  const naslag = s._geenTekst ? _spreukLink(s.name) : '';
  const markers = [
    s.source === 'eigen' ? (() => {
      // "Eigen" zei alleen dát hij van deze campagne is. Is de herkomst
      // ingevuld, dan zegt de tag ook wélke soort eigen — dat is de vraag die
      // straks telt bij het delen.
      const h = _HERKOMST_LABEL[s.herkomst];
      return `<span class="spreuk-tag spreuk-tag--eigen${s.herkomst === 'overgenomen' ? ' spreuk-tag--overgenomen' : ''}"
        title="${h ? esc(h) + ' \u2014 van deze campagne' : 'Eigen spreuk van deze campagne'}">${icon('sparkles')} ${esc(h || 'Eigen')}</span>`;
    })() : '',
    s.ritual        ? `<span class="spreuk-tag" title="Ritual">${icon('scroll-text')} Ritual</span>` : '',
    s.concentration ? `<span class="spreuk-tag" title="Concentration">${icon('eye')} Concentration</span>` : '',
    naslag ? `<a class="spreuk-tag spreuk-tag--naslag" href="${esc(naslag)}" target="_blank" rel="noopener"
      onclick="event.stopPropagation()" title="De beschrijving staat hier niet — zoek hem elders op">${icon('book-open')} Naslag</a>` : '',
    _metgezelKnop(s),
  ].filter(Boolean).join('');
  // "Concentration, up to 1 minute" én een aparte Concentration-tag eronder is
  // twee keer hetzelfde; op het kaartje volstaat de duur zonder het voorvoegsel.
  const duur = _str(s.duration).replace(/^concentration,\s*(up to\s*)?/i, '');
  const stats = [
    _statCell('Casting', s.casting_time), _statCell('Range', s.range),
    _statCell('Components', _components(s)), _statCell('Duration', duur),
  ].join('');
  return `
    <div class="entity-card spreuk-card" onclick="window.spreuken.open('${escArg(s.index)}')" title="${esc(s.name)}"
      style="--school-c1:${col.c1};--school-c2:${col.c2}">
      <div class="card-accent bar-spreuken"></div>
      <span class="spreuk-card-niv">${_levelShort(s.level)}</span>
      ${isPlayer() ? `<button class="spreuk-card-add${_myBook.has(s.index) ? ' is-added' : (_wacht(s.index) ? ' is-wachtend' : '')}" data-idx="${esc(s.index)}"
        onclick="event.stopPropagation();window.spreuken.addToBook('${escArg(s.index)}',this)"
        title="${_myBook.has(s.index) ? 'Staat in je spreukenboek' : (_wacht(s.index) ? 'De DM moet dit nog goedkeuren' : 'Vraag de DM om deze spreuk')}">${icon(_myBook.has(s.index) ? 'check' : (_wacht(s.index) ? 'hourglass' : 'plus'))}</button>` : ''}
      <div class="card-img-wrap spreuk-card-img-wrap">
        <div class="spreuk-card-silhouet">${icon(col.icon)}</div>
        <img class="spreuk-card-img" src="${_imgUrl(s)}" alt="" loading="lazy"
          style="${focus ? `object-position:${esc(focus)}` : ''}"
          onload="this.classList.add('is-on')" onerror="this.remove()">
      </div>
      <div class="entity-card-body spreuk-card-body">
        <div class="spreuk-card-name">${esc(s.name)}</div>
        <div class="spreuk-card-meta">${esc(_levelLabel(s.level))}${school ? ` · ${esc(school)}` : ''}</div>
        ${stats ? `<div class="spreuk-stats">${stats}</div>` : ''}
        ${markers ? `<div class="spreuk-card-tags">${markers}</div>` : ''}
      </div>
    </div>`;
}

// **Een spreuk die je iets geeft dat meeloopt.** Find Familiar, Summon Beast,
// Animate Dead: vijftien spreuken leveren een wezen, en dat wezen heeft achter
// de deur Familiars in Naslag zijn eigen kaartje met zijn gedaantes en zijn
// statblok. De server hangt de naam aan de spreuk (`_metgezel`, zie
// `lib/bronnen.js`) — `metgezellen.json` is de enige bron van die koppeling, en
// die wijst ook de andere kant op.
//
// **Eén of meer.** In de meegeleverde bron roept elke spreuk er precies één op,
// maar een spreuk die deze campagne verzon mag er meer koppelen — en dan hoort
// er ook meer dan één knop te staan. `_metgezellen` is daarom de lijst en
// `_metgezel` de eerste; één vorm aan beide kanten.
const _metgezellenVan = s => (Array.isArray(s?._metgezellen) && s._metgezellen.length)
  ? s._metgezellen : (s?._metgezel?.naam ? [s._metgezel] : []);

function _metgezelKnop(s, klasse = 'spreuk-tag') {
  return _metgezellenVan(s).map(m => `<button type="button" class="${klasse} spreuk-tag--metgezel"
    onclick="event.stopPropagation();window.bestiarium?.openOpNaam?.('${escArg(m.bronNaam || m.naam)}')"
    title="Bekijk ${esc(m.naam)} in Naslag">${icon('paw-print')} ${esc(m.naam)}</button>`).join('');
}

// **Een spreuk die je een voorwerp geeft.** Dertien spreuken laten iets achter
// dat een AC, HP of een telbaar aantal uses heeft, en dat zijn precies de
// getallen die je midden in een gevecht niet in de lopende tekst wil opzoeken.
// De zeef en de velden staan in `bronnen/spreukvoorwerpen.json`; de server hangt
// ze aan de spreuk (`_voorwerp`, zie `lib/bronnen.js`), net als bij een metgezel.
//
// **Wat het kost staat hier niet.** Dat staat al in de Components-regel erboven,
// compleet met het bedrag en of de spreuk het verbruikt ("a gem-encrusted bowl
// worth 1,000+ GP, which the spell consumes"). Twee plekken die hetzelfde
// zeggen lopen uiteen, dus dit blok gaat alleen over wat je krijgt.
const _VW_VELD = [
  ['ac',      'AC'],
  ['hp',      'HP'],
  ['damage',  'Schade'],
  ['healing', 'Geneest'],
  ['props',   'Eigenschappen'],
  ['aantal',  'Hoeveel'],
  ['uses',    'Te gebruiken'],
  ['draagt',  'Draagt'],
  ['waarde',  'Waarde'],
];

function _vwWaarde(sleutel, v) {
  if (sleutel === 'props')  return (Array.isArray(v) ? v : [v]).join(' \u00b7 ');
  if (sleutel === 'aantal') return `${v}${v === 1 ? ' stuk' : ' stuks'}`;
  if (sleutel === 'uses')   return `${v}\u00d7`;
  return String(v);
}

function _voorwerpBlokHtml(s) {
  const v = s._voorwerp;
  if (!v?.naam) return '';
  const rijen = _VW_VELD
    .filter(([k]) => v[k] !== undefined && v[k] !== null && v[k] !== '' && !(Array.isArray(v[k]) && !v[k].length))
    .map(([k, label]) => [label, _vwWaarde(k, v[k])]);
  // Hoe lang het er blijft komt uit het duurveld van de spreuk zelf, afgeleid
  // door lib/spreukduur.js. Staat er niets bruikbaars (Creation hangt van het
  // materiaal af), dan komt de regel er niet — liever geen regel dan een lege.
  const maat = s._duur?.maat || '';
  if (maat) rijen.push(['Hoe lang', maat]);
  if (!rijen.length) return '';
  return `
    <div class="spreuk-voorwerp">
      <div class="spreuk-voorwerp-kop">${icon('package')} Wat je krijgt<span class="spreuk-voorwerp-naam">${esc(v.naam)}</span></div>
      <dl class="spreuk-voorwerp-rijen">
        ${rijen.map(([l, w]) => `<dt>${esc(l)}</dt><dd>${esc(w)}</dd>`).join('')}
      </dl>
      ${v.kort ? `<p class="spreuk-voorwerp-kort">${esc(v.kort)}</p>` : ''}
    </div>`;
}

// ── Tegels ──────────────────────────────────────────────────────────────────
// Dezelfde drie standen als de archief-tabbladen (zie TEGEL_TYPES in
// render-campagne.js): dicht (plaat + naam), open (2×2 met bladen die je
// omdraait) en het venster — hier het eigen spreukdetail. De beweging leent de
// hulpjes van daar (`_tegelFlip`, `_tegelBlader`, `_tegelVensterUit`), dus er is
// maar één soort beweging in de app. Het oude kaartje (`_card`) blijft staan
// als terugval voor wanneer die hulpjes er nog niet zijn.
let _openId = null;
const _blad = {};
let _sluitAnim = null;   // de krimpbeweging terug naar de tegel, gezet door vergroot()
const _BLAD_ICOON = { portret: 'image', schets: 'play', gegevens: 'clipboard-list', beschrijving: 'book-open', hoger: 'chevrons-up' };

// Dezelfde opmaak als het detailvenster: damage-getinte dice, DC's, lijstjes.
function _tekstHtml(s, t) {
  const diceColor = window.app?.sbDiceColor?.(s.damage);
  const html = window.app?.renderSpellDesc
    ? window.app.renderSpellDesc(t, { diceColor })
    : annot((window.app?.mdToHtml || (x => esc(x).replace(/\n/g, '<br>')))(t));
  // [[Andere spreuk]] als gewone naam: op een tegel tik je om te bladeren,
  // niet om weg te springen. Het venster maakt er wél een link van.
  return String(html).replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (_, n, al) => esc((al || n).trim()));
}

// Een leeg blad bestaat niet. Staat de tekst er niet (geen SRD, geen eigen
// tekst), dan is het beschrijvingsblad de verwijzing naar buiten — dat is wat
// er over de spreuk te zeggen valt.
function _bladen(s) {
  const bladen = [{ soort: 'portret', label: 'Plaat' }];
  const rijen = [
    ['Casting Time', _str(s.casting_time)], ['Range', _str(s.range)],
    ['Components', _components(s)], ['Duration', _str(s.duration)],
    ['Classes', _classNames(s).join(', ')],
  ].filter(([, v]) => String(v).trim());
  const merken = [s.ritual ? 'Ritual' : '', s.concentration ? 'Concentration' : ''].filter(Boolean);
  const mg = _metgezelKnop(s);
  if (rijen.length || merken.length || mg) bladen.push({ soort: 'gegevens', label: 'Gegevens', html: `
    ${merken.length || mg ? `<div class="tegel-badges">${merken.map(m => `<span class="spreuk-tag">${icon(m === 'Ritual' ? 'scroll-text' : 'eye')} ${m}</span>`).join('')}${mg}</div>` : ''}
    <dl class="tegel-gegevens">${rijen.map(([k, v]) => `<div class="tegel-gegeven"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` });
  const schets = window.schetsen?.spellHtml(s, 'tegel');
  if (schets) bladen.push({ soort: 'schets', label: 'Schets', html: schets });
  const desc = _desc(s);
  if (desc) bladen.push({ soort: 'beschrijving', label: 'Beschrijving', tekst: desc,
    html: `<div class="tegel-tekst spreuk-tegel-tekst">${_tekstHtml(s, desc)}</div>` });
  else if (s._geenTekst && _spreukLink(s.name)) bladen.push({ soort: 'beschrijving', label: 'Beschrijving',
    html: `<div class="tegel-tekst">${kortHtml(s) || '<p>De beschrijving staat niet in de vrij te gebruiken SRD, dus hij staat hier niet.</p>'}
      <p><a class="spreuk-tag spreuk-tag--naslag" href="${esc(_spreukLink(s.name))}" target="_blank" rel="noopener"
        onclick="event.stopPropagation()">${icon('book-open')} Lees hem elders</a></p></div>` });
  const hoger = _higher(s);
  if (hoger) bladen.push({ soort: 'hoger', label: 'At Higher Levels', tekst: hoger,
    html: `<div class="tegel-tekst spreuk-tegel-tekst">${_tekstHtml(s, hoger)}</div>` });
  return bladen;
}

function _bladInhoud(s, b) {
  const school = _school(s);
  if (b.soort === 'portret') {
    return `<div class="tegel-naamband tegel-naamband--groot">
      <span class="card-name">${esc(s.name)}</span>
      <span class="tegel-ondertitel">${esc(_levelLabel(s.level))}${school ? ` · ${esc(school)}` : ''}</span></div>`;
  }
  const col = _schoolCol(school);
  return `<div class="tegel-vel">
    <div class="tegel-vel-kop">${icon(_BLAD_ICOON[b.soort] || 'square')} ${esc(b.label)}<span class="tegel-vel-naam">${esc(s.name)}</span>
      <span class="tegel-vel-portret spreuk-tegel-zegel" style="--school-c1:${col.c1};--school-c2:${col.c2}">${icon(col.icon)}</span></div>
    <div class="tegel-vel-tekst">${b.html}</div>
  </div>`;
}

// De knop van de speler: vragen, aangevraagd (zandloper) of in je boek. Zelfde
// klasse en data-idx als op het oude kaartje, dus _markAdded/_markWachtend
// werken hem ook bij.
function _boekKnop(s) {
  if (!isPlayer()) return '';
  const inBoek = _myBook.has(s.index), wacht = _wacht(s.index);
  return `<button class="tegel-knop spreuk-card-add spreuk-tegel-add${inBoek ? ' is-added' : (wacht ? ' is-wachtend' : '')}" data-idx="${esc(s.index)}"
    onclick="window.spreuken.addToBook('${escArg(s.index)}',this)"
    title="${inBoek ? 'Staat in je spreukenboek' : (wacht ? 'De DM moet dit nog goedkeuren' : 'Vraag de DM om deze spreuk')}">${icon(inBoek ? 'check' : (wacht ? 'hourglass' : 'plus'))}</button>`;
}

// **Waar een spreuk vandaan komt, hoort op de tegel.** Op de oude kaart stond
// dat als tag (*Eigen*, *Zelf verzonnen*, *Aangepast*, *Overgenomen* in het
// rood); bij de overstap naar tegels bleef hij in `_card()` achter. Ritual,
// Concentration en de wegwijzer naar buiten staan nog wél op de bladen één tik
// dieper, maar de herkomst nergens — en dat is juist de enige die gevolgen
// heeft: hij zegt wat overgeschreven is uit andermans boek en dus niet mee de
// deur uit mag als campagnes ooit materiaal delen.
function _herkomstMerk(s) {
  if (s.source !== 'eigen') return '';
  const label = _HERKOMST_LABEL[s.herkomst] || 'Eigen';
  const rood = s.herkomst === 'overgenomen' ? ' spreuk-tegel-herkomst--overgenomen' : '';
  return `<span class="spreuk-tegel-herkomst${rood}" title="${esc(label)} \u2014 van deze campagne">${esc(label)}</span>`;
}

function _tegel(s) {
  const id = esc(s.index);
  const school = _school(s);
  const col = _schoolCol(school);
  const focus = _focus(s);
  const inBoek = isPlayer() && _myBook.has(s.index);
  const klassen = `entity-card tegel spreuk-tegel no-img${inBoek ? ' spreuk-tegel--inboek' : ''}`;
  // Zonder plaat staat het schoolteken op de schoolkleur; met plaat haalt
  // `onload` de no-img eraf. Andersom (eerst aannemen dat er een plaat is) gaf
  // bij 500 spreuken zonder plaat een raster vol knipperende lege vlakken.
  const beeld = `<span class="tegel-icoon spreuk-tegel-icoon" aria-hidden="true">${icon(col.icon)}</span>
    <img class="tegel-img spreuk-tegel-img" loading="lazy" src="${api.thumbUrl('spell-img-' + s.index)}" alt=""
      style="${focus ? `object-position:${esc(focus)}` : ''}"
      onload="this.closest('.tegel')?.classList.remove('no-img')" onerror="this.remove()">`;
  const niv = `<span class="spreuk-tegel-niv" title="${esc(_levelLabel(s.level))}">${_levelShort(s.level)}</span>`;
  const klik = `onclick="window.spreuken.tegel('${id}')"
    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.spreuken.tegel('${id}')}"`;
  const stijl = `style="--school-c1:${col.c1};--school-c2:${col.c2}"`;
  if (_openId !== s.index) {
    return `<div class="${klassen}" data-sleutel="${id}" role="button" tabindex="0" title="${esc(s.name)}" ${stijl} ${klik}>
      <div class="card-accent bar-spreuken"></div>
      ${beeld}${niv}
      ${inBoek ? `<span class="spreuk-tegel-merk" title="Staat in je spreukenboek">${icon('check')}</span>` : ''}
      ${_herkomstMerk(s)}
      <div class="tegel-naamband"><span class="card-name">${esc(s.name)}</span></div>
    </div>`;
  }
  const bladen = _bladen(s);
  const j = Math.min(_blad[s.index] || 0, bladen.length - 1);
  return `<div class="${klassen} tegel--open" data-sleutel="${id}" role="button" tabindex="0" ${stijl} ${klik}
    aria-label="${esc(s.name)}, blad ${j + 1} van ${bladen.length}">
    <div class="card-accent bar-spreuken"></div>
    ${beeld}${niv}
    <div class="tegel-blad" data-soort="${bladen[j].soort}">${_bladInhoud(s, bladen[j])}</div>
    <div class="tegel-voet" onclick="event.stopPropagation()">
      <div class="tegel-punten">${window._tegelPijlHtml(-1, bladen.length)}${bladen.map((b, k) => `<button class="tegel-punt${k === j ? ' is-aan' : ''}"
        title="${esc(b.label)}" onclick="window.spreuken.naar('${id}',${k})">${icon(_BLAD_ICOON[b.soort] || 'square')}</button>`).join('')}${window._tegelPijlHtml(1, bladen.length)}</div>
      ${_boekKnop(s)}
      <button class="tegel-knop" title="De hele spreuk" onclick="window.spreuken.vergroot('${id}')">${icon('maximize-2')}</button>
      <button class="tegel-knop" title="Kleiner" onclick="window.spreuken.dicht()">${icon('minimize-2')}</button>
    </div>
  </div>`;
}

// `alleen` zijn de sleutels die écht veranderen (de tegel die dichtgaat en de
// tegel die opengaat). De rest verschuift alleen, en dat doet FLIP met een
// transform op de knooppunten die er al staan. Het hele raster opnieuw
// opbouwen kostte hier 220 ms met 523 spreuken — gemeten op productie, en
// precies de hapering die je voelde.
function _herteken(alleen) {
  const grid = document.getElementById('spreuk-grid');
  if (!grid || !window._tegelFlip) return _paintGrid();
  if (alleen && window._tegelWissel) {
    const wil = alleen.filter(Boolean);
    window._tegelFlip(grid, () => {
      const nieuw = window._tegelWissel(grid, wil, (k) => {
        const s = (_all || []).find(x => x.index === k);
        return s ? _tegel(s) : '';
      });
      // Niet alles teruggevonden (een filter veranderde intussen): dan toch
      // het hele raster, liever traag dan scheef.
      if (nieuw.length !== wil.length) _paintGrid();
      window.schetsen?.start(grid.querySelector('.tegel--open'));
    });
    return;
  }
  window._tegelFlip(grid, () => _paintGrid());
}

// Na zoeken of filteren: wat wegvalt vervaagt, de rest schuift bij.
function _zacht() {
  const grid = document.getElementById('spreuk-grid');
  if (!grid || !window._tegelFlip) return _paintGrid();
  window._tegelFlip(grid, () => _paintGrid(), { zacht: true });
}

document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || !_openId) return;
  if (document.getElementById('spreuk-detail-overlay')?.classList.contains('active')) return;
  if (window.app?.state?.activeSection !== 'spreuken') return;
  window.spreuken.dicht();
});

// ── Filterrij (niveau + klasse) ──
function _filterBar() {
  // Dezelfde balk als bij "Spreuken toevoegen": elf knopjes (Alle, C, 1…9)
  // namen een hele regel terwijl je er bijna altijd een bereik uit wilt.
  // Eén helper, op window gezet door app.js, zodat de twee plekken niet uit
  // elkaar kunnen lopen.
  const aanwezig = [...new Set((_all || []).map(s => Number(s.level) || 0))].sort((a, b) => a - b);
  const levels = aanwezig.length > 1
    ? window._lvlSchuifHtml({
        aanwezig, van: _filters.van, tot: _filters.tot,
        schuif: 'window.spreuken.setLvlBereik', reset: 'window.spreuken.resetLvlBereik',
      })
    : '';
  const klasOpts = ['<option value="">Alle classes</option>']
    .concat(_classes.map(c => `<option value="${esc(c)}"${_filters.klasse === c ? ' selected' : ''}>${esc(c)}</option>`));
  // Speler met spreuk-klasse(n): toggle "Alleen mijn klasse" (standaard aan).
  const toggle = _isCaster
    ? `<button class="spreuk-klasfilter${_filters.mijnKlasse ? ' active' : ''}" onclick="window.spreuken.toggleMijnKlasse()"
         title="Toon alleen spreuken van jouw class${_myClasses.length ? ` (${_myClasses.join(', ')})` : ''}">${icon('user')} Alleen mijn class</button>`
    : '';
  // De handmatige klasse-select is overbodig zolang "alleen mijn klasse" aan staat.
  const select = (_isCaster && _filters.mijnKlasse)
    ? ''
    : `<select class="spreuk-class-select" onchange="window.spreuken.setKlasse(this.value)">${klasOpts.join('')}</select>`;
  // De school stond wel groot op elk kaartje (met een eigen kleur) maar viel niet
  // te filteren, terwijl dat de indeling is waar een caster in denkt. Acht
  // scholen is een brede rij, dus die zit achter een trechterknop — en sinds
  // 11 sep staan Ritual en Concentration daar bij: het zijn filters op een
  // eigenschap, net als de school, en de balk werd anders een muur van knoppen.
  // Altijd zichtbaar blijven niveau en klasse; daar grijp je het vaakst naar.
  const scholen = [...new Set((_all || []).map(_school).filter(Boolean))].sort();
  // Ritual en concentration stonden al als tag op het kaartje, maar je kon er
  // niet op filteren — terwijl "welke van mijn spreuken kosten concentratie?"
  // een vraag is die je aan tafel stelt.
  const eigenschappen = `
    <button class="spreuk-school-btn spreuk-eig-btn${_filters.ritual ? ' active' : ''}"
      onclick="window.spreuken.toggleEigenschap('ritual')" title="Alleen spreuken die als ritual gecast kunnen worden">${icon('scroll-text')} Ritual</button>
    <button class="spreuk-school-btn spreuk-eig-btn${_filters.concentratie ? ' active' : ''}"
      onclick="window.spreuken.toggleEigenschap('concentratie')" title="Alleen spreuken die concentration vragen">${icon('eye')} Concentration</button>`;
  const _eigAan = !!(_filters.ritual || _filters.concentratie);
  const scholenUit = !_scholenOpen && !_filters.school && !_eigAan;
  const schoolKnop = `
    <button class="sf-toggle-btn${(_filters.school || _eigAan) ? ' sf-toggle-btn--active' : ''}" onclick="window.spreuken.toggleScholen()"
      title="Filter op school, ritual en concentration"><svg width="13" height="11" viewBox="0 0 13 11" fill="currentColor"><polygon points="0,0 13,0 8,5.5 8,11 5,11 5,5.5"/></svg></button>`;
  const schoolRij = `
    <div class="spreuk-scholen${scholenUit ? ' spreuk-scholen--dicht' : ''}">
      ${scholen.length ? `<button class="spreuk-school-btn${_filters.school ? '' : ' active'}" onclick="window.spreuken.setSchool(null)">Alle scholen</button>
      ${scholen.map(sc => {
        const c = _schoolCol(sc);
        return `<button class="spreuk-school-btn${_filters.school === sc ? ' active' : ''}"
          style="--school-c2:${c.c2}" onclick="window.spreuken.setSchool('${escArg(sc)}')">${icon(c.icon)} ${esc(sc)}</button>`;
      }).join('')}` : ''}
      ${eigenschappen}
    </div>`;
  return `
    <div class="spreuk-filters">
      <div class="spreuk-levels">${levels}</div>
      ${toggle}
      ${select}
      ${schoolKnop}
      ${schoolRij}
    </div>`;
}

// Herrender alleen de filterrij in-place (zonder profiel/boek opnieuw op te halen).
function _refreshFilterBar() {
  const fb = _container?.querySelector('.spreuk-filters');
  if (fb) fb.outerHTML = _filterBar();
}

function _paintGrid() {
  const grid = document.getElementById('spreuk-grid');
  if (!grid) return;
  const list = _filtered();
  const tegels = !!window._tegelFlip;
  grid.classList.toggle('tegel-raster', tegels);
  grid.innerHTML = list.length
    ? list.map(tegels ? _tegel : _card).join('')
    : `<p class="spreuk-empty">Geen spreuken gevonden.</p>`;
}

// Een filterstand die van buiten gezet is (vanuit de level-up) maar nog niet
// toegepast kon worden omdat de sectie nog getekend moest worden.
let _wachtendFilter = null;

export async function renderSpreuken(container) {
  _container = container || document.getElementById('section-spreuken');
  if (!_container) return;
  { const o = window._overgang; o.wacht(_container, o.skelet.kop() + o.skelet.tegels(12, 'spreuken'), '.cards-grid'); }
  await _load();
  if (window.app?.state?.activeSection !== 'spreuken') return; // tijdens laden gewisseld

  if (_wachtendFilter) { Object.assign(_filters, _wachtendFilter); _wachtendFilter = null; }

  // Openstaande verzoeken: de speler ziet zijn eigen, de DM die van alle party's.
  try { _verzoeken = (await api.getSpellRequests())?.requests || []; } catch { _verzoeken = []; }

  // Speler: huidig spreukenboek (markeren) + eigen klasse(n) (filter "alleen mijn klasse")
  _myBook = new Set(); _myClasses = []; _isCaster = false;
  if (isPlayer()) {
    const charId = window.app.state.characterId;
    try {
      const mine = await api.getPlayerSpells(charId);
      _myBook = new Set((mine || []).map(s => s.index));
    } catch { /* leeg = niets gemarkeerd */ }
    try {
      const prof = await api.getPlayerProfile(charId);
      const multiOn = prof?.multiclass === true || prof?.multiclass === 'true';
      _myClasses = [prof?.klasse, multiOn ? prof?.multiKlasse : null]
        .filter(Boolean)
        .map(c => window.app?.spellClassEN?.(c) || String(c).trim())
        .filter(Boolean);
      // Een Eldritch Knight leert van de Wizard-lijst: de casting weet welke, de naam van zijn class niet.
      const cast = (await api.get(`/player-casting/${charId}`).catch(() => null))?.bronnen || [];
      if (cast.length) _myClasses = [...new Set(cast.flatMap(b => b.lijst))];
      _isCaster = _myClasses.length > 0 && (_all || []).some(s => _myClasses.some(cEN => _matchClass(s, cEN)));
    } catch { /* geen klasse-info → toon alles */ }
    if (window.app?.state?.activeSection !== 'spreuken') return;
  }

  _container.innerHTML = `
    <div class="section-banner section-banner--entity section-banner--spreuken">
      <div class="section-banner-head">
        <!-- De weg terug. De spreuken horen sinds 19 nov 2026 bij het
             Heldenboek — daar is alles wat een personage kan zijn of kennen —
             en dit is hun eigen scherm. Zonder deze knop is het een
             doodlopende gang: je komt er via een deur en er is geen deur
             terug. -->
        <button class="sbs-terug" onclick="window.app.switchSection('vaardigheden')"
          title="Terug naar het Heldenboek">${icon('chevron-left')}</button>
        <div class="section-banner-icon-wrap">${icon('sparkles')}</div>
        <div class="section-banner-info">
          <div class="section-banner-label">Spreuken</div>
          <div class="section-banner-desc-line">Alle spreuken van deze wereld.</div>
        </div>
        <!-- Zoekvak, boekje en + horen in dezelfde flexrij als op de andere
             tabbladen; het boekje hing hier in een eigen div met een losse
             marge, en de +-knop stond er daarna nóg eens naast. -->
        <div class="section-banner-search">
          <div class="sbs-input-wrap">
            <span class="sbs-icon">⌕</span>
            <input type="text" class="sbs-input search-input" placeholder="Zoek spreuk…"
              value="${esc(_filters.q)}" oninput="window.spreuken.search(this.value)">
          </div>
          ${window._helpBtn?.('spreuken') ?? ''}
          ${isDM() ? `<button class="sbs-add-btn" onclick="window.spreuken.nieuw()" title="Eigen spreuk toevoegen">${icon('plus')}</button>` : ''}
        </div>
      </div>
      <div class="section-banner-rule"><span class="section-banner-ornament">◆</span></div>
    </div>
    <div class="spreuk-wrap">
      <div id="spreuk-verzoeken">${_verzoekenBalkHtml()}</div>
      ${_filterBar()}
      <div class="cards-grid grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4" id="spreuk-grid"></div>
    </div>`;
  _paintGrid();
}

// **De haken horen nergens op het scherm.** Spreukteksten uit de SRD verwijzen
// naar elkaar met [[Wall of Force]]. Dat is geen kaartje in het archief, dus de
// gewone wikilink-resolver kent die naam niet en liet de haken staan — 80 van
// de 544 spreuken dragen er een, in hun beschrijving, hun higher_level, hun
// casting time en zelfs in hun material. Hier zoeken we in de spreukenlijst
// zelf: gevonden is klikbaar, niet gevonden is gewoon de naam. Nooit de haken.
//
// Hij staat op modulebereik en op `window.spreuken`, want het spreukenboek in
// app.js toont dezelfde teksten en zou anders zijn eigen kopie krijgen — twee
// resolvers voor dezelfde haakjes lopen uit elkaar.
export function linkTekst(html) {
  return String(html ?? '').replace(
    /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g,
    (_, naam, alias) => {
      const doel = (_all || []).find(x => (x.name || '').toLowerCase() === naam.trim().toLowerCase());
      const tekst = esc((alias || naam).trim());
      return doel
        ? `<a class="spreuk-verwijzing" onclick="window.spreuken.open('${escArg(doel.index)}')" title="Open ${tekst}">${tekst}</a>`
        : tekst;
    });
}

// ── Detail-modal ──
function _detailHtml(s) {
  const school = _school(s);
  const col    = _schoolCol(school);
  const focus  = _focus(s);
  // Waarden zijn al HTML (geannoteerd / componenten met V/S/M-tooltips).
  const rows = [
    ['Casting Time', annot(linkTekst(esc(_str(s.casting_time))))],
    ['Range', annot(linkTekst(esc(_str(s.range))))],
    ['Components', _componentsHtml(s)],
    // Staat "Concentration" al in de duurtekst zelf ("Concentration, up to 1
    // minute"), dan is het achtervoegsel een herhaling — zelfde regel als op het
    // kaartje in het overzicht.
    ['Duration', annot(esc(_str(s.duration)
      + ((s.concentration && !/concentration/i.test(_str(s.duration))) ? ' (concentration)' : '')))],
  ].filter(([, v]) => v && v.replace(/<[^>]*>/g, '').trim());
  const classes = _classNames(s);
  const desc    = _desc(s);
  const higher  = _higher(s);
  const diceColor = window.app?.sbDiceColor?.(s.damage);
  // Rijke spreuk-opmaak hergebruiken uit het spreukenboek: damage-getinte dice,
  // DC/saves/range-highlights, bullet-lijsten (- item) en tabellen. Valt terug op mdToHtml.
  // renderSpellDesc annoteert zelf al (glossary), dus geen extra annot() eromheen.
  const fmt = (t) => linkTekst(window.app?.renderSpellDesc
    ? window.app.renderSpellDesc(t, { diceColor })
    : annot((window.app?.mdToHtml || (x => esc(x).replace(/\n/g, '<br>')))(t)));
  return `
    <div class="spreuk-detail-card" data-spreuk-index="${esc(s.index)}" style="--school-c1:${col.c1};--school-c2:${col.c2}">
      <button class="spreuk-detail-close" onclick="window.spreuken.close()" title="Sluiten">${icon('x')}</button>
      <div class="spreuk-detail-head">
        <div class="spreuk-detail-title">${esc(s.name)}</div>
        <div class="spreuk-detail-sub">${esc(_levelLabel(s.level))}${school ? ` · ${esc(school)}` : ''}${s.ritual ? ' · Ritual' : ''}</div>
      </div>
      <div class="spreuk-detail-imgwrap">
        <img class="spreuk-detail-img" id="spreuk-detail-img" src="${_imgUrl(s)}" alt=""
          data-index="${esc(s.index)}" style="${focus ? `object-position:${esc(focus)}` : ''}"
          onload="this.classList.add('is-on'); window.spreuken._imgReady(true)" onerror="this.classList.remove('is-on'); window.spreuken._imgReady(false)">
      </div>
      ${isDM() ? `<details class="spreuk-focus-blok" id="spreuk-focus-blok" hidden>
        <summary>${icon('image')} Focuspunt bijstellen</summary>
        <div class="spreuk-focus-body">${window._fpBlokHtml({
          src: _imgUrl(s), value: focus || '50% 50%',
          previews: [{ cls: 'fp-prev--tegel', label: 'Kaartje' }],
        })}</div>
      </details>` : ''}
      ${isDM() ? `<div class="spreuk-dm-knoppen">
        <button class="spreuk-detail-imgbtn dm-only" onclick="window.spreuken.setImage('${escArg(s.index)}','${esc((s.name||'').replace(/'/g,''))}')">
          ${icon('image')} Afbeelding kiezen of uploaden</button>
        ${s.source === 'eigen' ? `
          <button class="spreuk-detail-imgbtn dm-only" onclick="window.spreuken.bewerk('${escArg(s.index)}')">${icon('pencil')} Bewerken</button>
          <button class="spreuk-detail-imgbtn dm-only spreuk-btn-weg" onclick="window.spreuken.verwijder('${escArg(s.index)}')">${icon('trash')} Verwijderen</button>` : ''}
      </div>
      <!-- Wie kent deze spreuk? Zelfde vraag als "wie heeft dit voorwerp" bij
           een kaartje; de administratie staat per speler, dus die halen we op. -->
      <div class="spreuk-wie" id="spreuk-wie-${esc(s.index)}"></div>` : ''}
      ${isPlayer() ? `<button class="spreuk-detail-addbtn${_myBook.has(s.index) ? ' is-added' : (_wacht(s.index) ? ' is-wachtend' : '')}" data-idx="${esc(s.index)}"
        onclick="window.spreuken.addToBook('${escArg(s.index)}',this)">${icon(_myBook.has(s.index) ? 'check' : (_wacht(s.index) ? 'hourglass' : 'plus'))} ${
          _myBook.has(s.index) ? 'In je spreukenboek'
            : _wacht(s.index) ? 'Aangevraagd — wacht op de DM'
            : 'Vraag de DM om deze spreuk'}</button>` : ''}
      ${window.schetsen?.spellHtml(s) || ''}
      <div class="spreuk-detail-props">
        ${rows.map(([l, v]) => `<div class="spreuk-detail-prop"><span class="spreuk-detail-prop-lbl">${esc(l)}</span><span>${v}</span></div>`).join('')}
      </div>
      ${_metgezellenVan(s).length ? `<div class="spreuk-detail-metgezel">
        <span class="spreuk-detail-prop-lbl">Wat je oproept</span>
        ${_metgezelKnop(s, 'spreuk-detail-imgbtn')}</div>` : ''}
      ${_voorwerpBlokHtml(s)}
      ${desc   ? `<div class="spreuk-detail-desc">${fmt(desc)}</div>` : ''}
      ${higher ? `<div class="spreuk-detail-higher"><span class="spreuk-detail-higher-lbl">At Higher Levels.</span> ${fmt(higher)}</div>` : ''}
      ${kortHtml(s)}
      ${_bronRegel(s)}
      <!-- De overschrijf-tekst is er voor bróntekst; bij een eigen spreuk bewerk
           je gewoon de spreuk zelf, anders zijn er twee plekken met dezelfde tekst. -->
      ${isDM() && s.source !== 'eigen' ? `
        <details class="spreuk-eigen" ${desc ? '' : 'open'}>
          <summary>${icon('pencil')} ${s._eigen ? 'Jouw beschrijving' : desc ? 'Eigen beschrijving schrijven' : 'Beschrijving invullen'}</summary>
          <p class="spreuk-eigen-hint">Vervangt de tekst hierboven — jouw spelers zien alleen wat jij hier schrijft. Maak je het veld leeg, dan komt de oorspronkelijke tekst terug.</p>
          <textarea class="spreuk-eigen-tekst" id="spreuk-eigen-${esc(s.index)}" rows="6"
            placeholder="Wat doet deze spreuk aan jouw tafel?">${esc(s._eigen ? desc : '')}</textarea>
          <button class="spreuk-detail-imgbtn" onclick="window.spreuken.saveTekst('${escArg(s.index)}')">
            ${icon('save')} Beschrijving opslaan</button>
          <span class="spreuk-eigen-status" id="spreuk-eigen-status-${esc(s.index)}"></span>
        </details>` : ''}
      ${classes.length ? `<div class="spreuk-detail-classes">${classes.map(c => {
        const cc = _CLASS_COL[c] || '#5a3a8c';
        return `<span class="spreuk-class-pill" style="--class-c:${cc}">${esc(c)}</span>`;
      }).join('')}</div>` : ''}
    </div>`;
}

// ── Eigen spreuk schrijven (DM) ─────────────────────────────────────────────
// Welke velden? Precies die van het bronformaat, niet meer en niet minder — dan
// hoeven kaartje, detailvenster, spreukenboek en het zoeken niets van een eigen
// spreuk te weten. Alleen de naam is verplicht; wat leeg blijft laat de server
// weg, zodat een korte spreuk geen rij lege regels krijgt.
// Waar een eigen spreuk vandaan komt. Geen smaakveldje: het beslist straks wat
// je met een andere campagne mag delen — zelf verzonnen mag mee, overgenomen
// uit uitgegeven materiaal niet.
const _EIG_HERKOMST = [
  { value: '',             label: '— niet opgegeven —' },
  { value: 'zelfbedacht',  label: 'Zelf verzonnen' },
  { value: 'aangepast',    label: 'Aangepast uit ander materiaal' },
  { value: 'overgenomen',  label: 'Overgenomen uit ander materiaal' },
];
const _HERKOMST_LABEL = {
  zelfbedacht: 'Zelf verzonnen',
  aangepast:   'Aangepast',
  overgenomen: 'Overgenomen',
};

const _EIG_SCHOLEN = ['Abjuration', 'Conjuration', 'Divination', 'Enchantment',
                      'Evocation', 'Illusion', 'Necromancy', 'Transmutation'];
// De klassenlijst komt van de server: die telt de eigen klassen van de campagne
// mee (progression.json). De negen PHB-casters staan er altijd bij, en zolang de
// server nog niet geantwoord heeft is dat het vangnet.
// **Wat een eigen spreuk kan oproepen.** De koppeling spreuk ↔ metgezel staat
// in `bronnen/metgezellen.json` op de metgezel (`geeft`), maar dat bestand is
// meegeleverde broncode: een spreuk die deze campagne verzon kan er niet in.
// Hij legt dezelfde relatie daarom van zijn eigen kant — en mag er meer dan
// één koppelen, want dat is precies wat een eigen summon-spreuk kan vragen.
// De lijst komt van de server (`oproepbaar` bij GET /spreuken/eigen), met de
// naam die deze campagne aan elke metgezel gaf.
let _EIG_OPROEPBAAR = [];
let _EIG_KLASSEN = ['Artificer', 'Bard', 'Cleric', 'Druid', 'Paladin',
                    'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];

function _eigVeld(label, id, waarde, hint = '', breed = false) {
  return `
    <label class="spreuk-eig-veld${breed ? ' spreuk-eig-veld--breed' : ''}">
      <span class="spreuk-eig-lbl">${esc(label)}</span>
      <input id="${id}" value="${esc(waarde ?? '')}" placeholder="${esc(hint)}">
    </label>`;
}

function _eigFormHtml(s) {
  const comps = (s?.components || []).map(c => String(c).toUpperCase());
  const klassen = _classNames(s || {});
  const summons = Array.isArray(s?.summons) ? s.summons : [];
  // `desc` en `higher_level` zijn in de bron een lijst alinea's; in het
  // tekstvak worden dat lege regels ertussen. Bij een nieuwe spreuk is er
  // helemaal niets — vandaar één helper in plaats van een ternary op `s`.
  const alinea = v => Array.isArray(v) ? v.join('\n\n') : String(v ?? '');
  return `
    <div class="spreuk-detail-card spreuk-eig-form">
      <button class="spreuk-detail-close" onclick="window.spreuken.close()" title="Sluiten">${icon('x')}</button>
      <!-- Zelfde kop als de kaartjes-editor: handeling, dan de naam van wat je
           bewerkt. Uitleg hoort in het boekje, niet als grijze regel eronder. -->
      <div class="spreuk-detail-head">
        <div class="spreuk-detail-title">${s ? 'Spreuk bewerken' : 'Nieuwe spreuk'}${
          s ? ` <span class="spreuk-eig-naam">\u203a ${esc(s.name)}</span>` : ''}</div>
      </div>
      <div class="spreuk-eig-raster">
        ${_eigVeld('Naam', 'eig-name', s?.name, 'Vloek van de Vlasbaard', true)}
        <label class="spreuk-eig-veld">
          <span class="spreuk-eig-lbl">Level</span>
          <select id="eig-level">
            ${[0,1,2,3,4,5,6,7,8,9].map(i => `<option value="${i}"${Number(s?.level) === i ? ' selected' : ''}>${i === 0 ? 'Cantrip' : `Level ${i}`}</option>`).join('')}
          </select>
        </label>
        <label class="spreuk-eig-veld">
          <span class="spreuk-eig-lbl">School</span>
          <select id="eig-school">
            <option value="">— kies —</option>
            ${_EIG_SCHOLEN.map(sc => `<option${_school(s || {}) === sc ? ' selected' : ''}>${sc}</option>`).join('')}
          </select>
        </label>
        <label class="spreuk-eig-veld" title="Bepaalt wat je later met een andere campagne mag delen: zelf verzonnen mag mee, overgenomen materiaal niet.">
          <span class="spreuk-eig-lbl">Herkomst</span>
          <select id="eig-herkomst">
            ${_EIG_HERKOMST.map(h => `<option value="${esc(h.value)}"${(s?.herkomst || '') === h.value ? ' selected' : ''}>${esc(h.label)}</option>`).join('')}
          </select>
        </label>
        ${_eigVeld('Casting Time', 'eig-casting', s?.casting_time, 'Action')}
        ${_eigVeld('Range', 'eig-range', s?.range, '60 feet')}
        ${_eigVeld('Duration', 'eig-duration', s?.duration, 'Instantaneous')}
        ${_eigVeld('Damage', 'eig-damage', s?.damage, '2d6 fire')}
        <div class="spreuk-eig-veld spreuk-eig-veld--breed">
          <span class="spreuk-eig-lbl">Components</span>
          <div class="spreuk-eig-vinkjes">
            ${['V','S','M'].map(c => `<label><input type="checkbox" id="eig-comp-${c}"${comps.includes(c) ? ' checked' : ''}> ${c}</label>`).join('')}
            <input id="eig-material" class="spreuk-eig-mat" value="${esc(s?.material ?? '')}" placeholder="materiaal (bij M)">
          </div>
        </div>
        <div class="spreuk-eig-veld spreuk-eig-veld--breed">
          <span class="spreuk-eig-lbl">Eigenschappen</span>
          <div class="spreuk-eig-vinkjes">
            <label><input type="checkbox" id="eig-ritual"${s?.ritual ? ' checked' : ''}> Ritual</label>
            <label><input type="checkbox" id="eig-conc"${s?.concentration ? ' checked' : ''}> Concentration</label>
          </div>
        </div>
        <div class="spreuk-eig-veld spreuk-eig-veld--breed">
          <span class="spreuk-eig-lbl">Classes</span>
          <div class="spreuk-eig-vinkjes">
            ${_EIG_KLASSEN.map(k => `<label><input type="checkbox" id="eig-kl-${k}"${klassen.includes(k) ? ' checked' : ''}> ${k}</label>`).join('')}
          </div>
        </div>
        ${_EIG_OPROEPBAAR.length ? `
        <div class="spreuk-eig-veld spreuk-eig-veld--breed"
          title="Wat deze spreuk oproept. Bij het casten biedt de app het aan; in het oproepvenster kiest de speler de gedaante.">
          <span class="spreuk-eig-lbl">Roept op</span>
          <div class="spreuk-eig-vinkjes">
            ${_EIG_OPROEPBAAR.map((c, i) => `<label title="${esc(c.geeft ? `In het boek: ${c.geeft}` : '')}">
              <input type="checkbox" id="eig-sum-${i}" data-naam="${esc(c.bronNaam)}"${
                summons.includes(c.bronNaam) ? ' checked' : ''}> ${esc(c.naam)}</label>`).join('')}
          </div>
        </div>` : ''}
        <label class="spreuk-eig-veld spreuk-eig-veld--breed">
          <span class="spreuk-eig-lbl">Beschrijving</span>
          <textarea id="eig-desc" rows="7" placeholder="Wat doet de spreuk? Een lege regel begint een nieuwe alinea.">${esc(alinea(s?.desc))}</textarea>
        </label>
        <label class="spreuk-eig-veld spreuk-eig-veld--breed">
          <span class="spreuk-eig-lbl">At Higher Levels</span>
          <textarea id="eig-hoger" rows="3" placeholder="Wat verandert er met een hogere Spell Slot?">${esc(alinea(s?.higher_level))}</textarea>
        </label>
      </div>
      <div class="spreuk-eig-knoppen">
        <button class="spreuk-detail-imgbtn" onclick="window.spreuken.eigenOpslaan('${escArg(s?.index || '')}')">${icon('save')} Opslaan</button>
        <button class="spreuk-detail-imgbtn" onclick="window.spreuken.close()">${icon('x')} Annuleren</button>
        <span class="spreuk-eigen-status" id="eig-status"></span>
      </div>
    </div>`;
}

function _eigLees() {
  const v = id => document.getElementById(id)?.value ?? '';
  const aan = id => !!document.getElementById(id)?.checked;
  return {
    name: v('eig-name').trim(),
    level: parseInt(v('eig-level'), 10) || 0,
    school: v('eig-school'),
    casting_time: v('eig-casting').trim(),
    range: v('eig-range').trim(),
    duration: v('eig-duration').trim(),
    damage: v('eig-damage').trim(),
    material: v('eig-material').trim(),
    components: ['V','S','M'].filter(c => aan(`eig-comp-${c}`)),
    ritual: aan('eig-ritual'),
    concentration: aan('eig-conc'),
    classes: _EIG_KLASSEN.filter(k => aan(`eig-kl-${k}`)),
    // De naam staat op het vinkje zelf en niet in de id: een metgezelnaam kan
    // een spatie of een koppelteken hebben (*Familiar — Pact of the Chain*) en
    // dan is hij geen bruikbare id.
    summons: _EIG_OPROEPBAAR.map((c, i) => (aan(`eig-sum-${i}`) ? c.bronNaam : null)).filter(Boolean),
    desc: v('eig-desc'),
    higher_level: v('eig-hoger'),
    herkomst: v('eig-herkomst'),
  };
}

// ── Wie kent deze spreuk? (DM) ──────────────────────────────────────────────
async function _wieLaden(index) {
  const host = document.getElementById(`spreuk-wie-${index}`);
  if (!host) return;
  let data = null;
  try { data = await api.spreukWie(index); } catch { host.innerHTML = ''; return; }
  const rijen = data?.spelers || [];
  if (!rijen.length) { host.innerHTML = `<div class="spreuk-wie-leeg">Niemand heeft deze spreuk in zijn boek.</div>`; return; }
  host.innerHTML = `
    <div class="spreuk-wie-kop">${icon('users')} Wie kent deze spreuk?</div>
    <div class="spreuk-wie-rijen">
      ${rijen.map(r => `
        <span class="spreuk-wie-rij">
          <span class="spreuk-wie-naam">${esc(r.naam)}</span>
          ${r.groep ? `<span class="spreuk-wie-groep">${esc(r.groep)}</span>` : ''}
          ${r.alwaysPrepared ? `<span class="spreuk-wie-merk" title="Altijd prepared">Always prepared</span>`
            : r.prepared ? `<span class="spreuk-wie-merk" title="Nu prepared">Prepared</span>` : ''}
          ${r.concentratie ? `<span class="spreuk-wie-merk spreuk-wie-merk--conc" title="Concentreert hier nu op">${icon('eye')} Actief</span>` : ''}
        </span>`).join('')}
    </div>`;
}

// ── Waar komt de tekst vandaan? ─────────────────────────────────────────────
// Een campagne die de PHB-teksten niet mag zien krijgt van de server de
// SRD 5.2-tekst waar die bestaat (`_srd`) — CC BY 4.0, dus mét bronvermelding —
// en anders niets (`_geenTekst`). In dat laatste geval heeft het geen zin om een
// leeg vak te tonen: dan wijzen we naar een plek waar de spreuk wél staat.
// Linken mag; overnemen niet.
const _SRD_TIP = 'Deze tekst komt uit de System Reference Document 5.2 van Wizards of the Coast, '
  + 'onder de Creative Commons Attribution 4.0 International License.';

// Eén sjabloon voor de hele app (`meta.bronLink`), gedeeld met de progressie —
// zie window.app.bronLink.
const _spreukLink = (naam) => window.app?.bronLink?.(naam, 'spells') || '';

function _bronRegel(s) {
  if (s._srd) {
    return `<p class="spreuk-bronregel" title="${esc(_SRD_TIP)}">
      ${icon('scroll-text')} Tekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>,
      Wizards of the Coast &middot; <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>
    </p>`;
  }
  if (s._geenTekst) {
    return `<div class="spreuk-geen-tekst">
      <p>${s.kort ? `De volledige tekst staat in ${esc(s.boek || 'het boek')}.` : 'De beschrijving van deze spreuk staat niet in de vrij te gebruiken SRD, dus hij staat hier niet.'}</p>
      ${_spreukLink(s.name) ? `<a class="spreuk-detail-imgbtn" href="${esc(_spreukLink(s.name))}" target="_blank" rel="noopener">
        ${icon('book-open')} Lees hem elders</a>` : ''}
      ${isDM() ? `<p class="spreuk-geen-tekst-dm">Of schrijf hem hieronder in je eigen woorden — dat is dan jouw tekst.</p>` : ''}
    </div>`;
  }
  return '';
}

// Het volgende spreukvenster is de volgende spreuk **in de lijst zoals je hem nu
// gefilterd ziet** — zelfde regel als bij de kaartjes.
// Het spreukvenster is een eigen overlay die in één keer opnieuw gevuld wordt,
// dus hier schuift het hele vel en niet alleen de inhoud.
const _VEL = {
  bak:  () => document.getElementById('spreuk-detail-overlay'),
  lijf: () => document.querySelector('#spreuk-detail-overlay > :not(.schuif-spook)'),
};
const _magSpreukBuur = () => !!_VEL.bak()?.classList.contains('active')
  && !!_VEL.bak().querySelector('[data-spreuk-index]');
function _spreukBuur(richting) {
  if (!_magSpreukBuur()) return;
  return window._schuif ? window._schuif.blader(richting, _spreukNaar, _VEL) : _spreukNaar(richting);
}
function _spreukNaar(richting) {
  const ov = document.getElementById('spreuk-detail-overlay');
  if (!ov?.classList.contains('active')) return;
  const huidig = ov.querySelector('[data-spreuk-index]')?.dataset.spreukIndex;
  if (!huidig) return;
  const lijst = _filtered();
  const i = lijst.findIndex(x => x.index === huidig);
  const doel = lijst[i + richting];
  if (i < 0 || !doel) return false;
  return window.spreuken.open(doel.index);
}

function _ensureOverlay() {
  let ov = document.getElementById('spreuk-detail-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'spreuk-detail-overlay';
    ov.className = 'spreuk-detail-overlay';
    window._veegNavigatie?.(ov, {
      vorige:   () => _spreukBuur(-1),
      volgende: () => _spreukBuur(1),
      volg: (dx) => { if (_magSpreukBuur()) window._schuif?.volg(dx, _VEL); },
      los:  () => window._schuif?.los(_VEL),
    });
    // Alleen een klik die buiten begon — zie app.js.
    (window.app?.sluitBijKlikBuiten || ((el, fn) => el.addEventListener('click', e => { if (e.target === el) fn(); })))(ov, () => window.spreuken.close());
    // Inline dice-notatie (damage-getint) → klik om te gooien, net als in het spreukenboek.
    ov.addEventListener('click', e => {
      const dice = e.target.closest('.sb-hl-dice');
      if (dice) { e.stopPropagation(); window._sbFlashRoll?.(dice.textContent.trim(), ''); }
    });
    document.body.appendChild(ov);
  }
  return ov;
}

// Staat er een verzoek open voor deze spreuk (van mij, of — als DM — van wie dan ook)?
const _wacht = (index) => _verzoeken.some(r => r.index === index);

// Werk de add-knoppen (kaart + detail) van één spreuk bij naar de "aangevraagd"-staat.
function _markWachtend(index) {
  const sel = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(index) : index;
  document.querySelectorAll(`.spreuk-card-add[data-idx="${sel}"]`).forEach(b => {
    b.classList.add('is-wachtend'); b.innerHTML = icon('hourglass'); b.title = 'De DM moet dit nog goedkeuren';
    b.disabled = false;
  });
  document.querySelectorAll(`.spreuk-detail-addbtn[data-idx="${sel}"]`).forEach(b => {
    b.classList.add('is-wachtend'); b.innerHTML = `${icon('hourglass')} Aangevraagd — wacht op de DM`;
  });
}

// De DM ziet bovenaan het tabblad wat er openstaat, met de voorrekening ernaast:
// wie vraagt het, welke klasse en level, en of de spreuk op die lijst staat.
// Bewust géén automatische weigering — zie de toelichting bij _spreukVoorrekenen
// in routes/api.js. Eén klik, met de reden ernaast.
function _verzoekenBalkHtml() {
  if (!isDM() || !_verzoeken.length) return '';
  return `<div class="claim-requests-bar">
    <div class="claim-requests-title">${icon('mail')} Openstaande spreukverzoeken (${_verzoeken.length})</div>
    ${_verzoeken.map(r => `
      <div class="claim-request-row">
        <span class="claim-request-info">
          <strong>${esc(r.requesterName)}</strong> wil <em>${esc(r.spellName)}</em> in zijn spreukenboek
          ${r.context ? `<span class="claim-request-context">${esc(r.context)}</span>` : ''}
        </span>
        <div class="claim-request-actions">
          <button class="claim-btn-approve" onclick="window.spreuken.verzoekAntwoord('${escArg(r.id)}',true)">${icon('check')} Goedkeuren</button>
          <button class="claim-btn-reject"  onclick="window.spreuken.verzoekAntwoord('${escArg(r.id)}',false)">${icon('x')} Weigeren</button>
        </div>
      </div>`).join('')}
  </div>`;
}

// Werk de add-knoppen (kaart + detail) van één spreuk bij naar de "toegevoegd"-staat.
function _markAdded(index) {
  const sel = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(index) : index;
  document.querySelectorAll(`.spreuk-card-add[data-idx="${sel}"]`).forEach(b => {
    b.classList.add('is-added'); b.innerHTML = icon('check'); b.title = 'Staat in je spreukenboek';
  });
  document.querySelectorAll(`.spreuk-detail-addbtn[data-idx="${sel}"]`).forEach(b => {
    b.classList.add('is-added'); b.innerHTML = `${icon('check')} In je spreukenboek`;
  });
}

// Naam → index, één keer opgebouwd. Genormaliseerd op kleine letters zonder
// leestekens, want in een statblok staat "Blindness/Deafness" en in de
// bibliotheek "blindness-deafness".
let _naamIndex = null;
// Voor spreuknamen in lopende tekst: één regex van alle namen van twee
// woorden of meer, en hun index erbij. Zie `linkInProza`.
let _prozaRe = null, _prozaIdx = null;
const _spNorm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

window.spreuken = {
  // De hele lijst, voor wie er zelf in wil zoeken (globaal zoeken).
  async alle() { if (!_all) await _load(); return _all || []; },

  // [[Naam]] in een spreuktekst oplossen. Het spreukenboek in app.js gebruikt
  // hem; zie `linkTekst` hierboven.
  linkTekst, kortHtml,

  // Maak van de spreuknamen in een statblok klikbare namen. Bewust **alleen**
  // binnen de lijstjes die renderStatblock heeft gemarkeerd (`Cantrips: …`,
  // `1st (3): …`): buiten die lijstjes zou "Shield" net zo goed een schild zijn
  // en "Light" gewoon licht. Zo blijft een verkeerde link uitgesloten in plaats
  // van onwaarschijnlijk.
  async linkInDom(rootEl) {
    const lijsten = rootEl?.querySelectorAll?.('.sb-spellijst');
    if (!lijsten?.length) return;
    if (!_all) await _load();
    if (!_naamIndex) {
      _naamIndex = new Map();
      for (const sp of (_all || [])) _naamIndex.set(_spNorm(sp.name), sp.index);
    }
    for (const el of lijsten) {
      if (el.dataset.gelinkt) continue;
      // Zit er een spreukenlijst ín deze? Dan is dit de omhulling (een
      // tabelcel waarvan de kop "Spells" zegt) en staan de namen daarbinnen al
      // apart gemarkeerd — bijvoorbeeld omdat ze als [[Healing Word]] getypt
      // zijn. Alleen de binnenste behandelen, anders knipt de buitenste de
      // elementen eronder weg terwijl we er nog overheen lopen.
      if (el.querySelector('.sb-spellijst')) continue;
      el.dataset.gelinkt = '1';
      // Splitsen op komma's: de namen staan altijd als opsomming. Wat geen
      // spreuk blijkt te zijn laten we woordelijk staan.
      el.innerHTML = el.innerHTML.split(',').map(deel => {
        const m = deel.match(/^(\s*)(.*?)(\s*)$/s);
        const [, voor, naam, na] = m;
        const kaal = naam.replace(/<[^>]+>/g, '');
        const idx = _naamIndex.get(_spNorm(kaal));
        if (!idx) return deel;
        return `${voor}<button type="button" class="sb-spell" title="Open ${kaal.replace(/"/g, '&quot;')} in het spreukenboek"
          onclick="event.stopPropagation();window.spreuken.open('${idx}')">${naam}</button>${na}`;
      }).join(',');
    }
  },
  // Spreuknamen in **lopende tekst**. Dat is riskanter dan in een lijstje, en
  // daarom geldt er één harde regel: alleen namen van **twee woorden of meer**.
  //
  // Nagemeten op de Druid-features: van de 32 spreuknamen die daar in proza
  // voorkomen zijn er 12 helemaal geen spreuk — "you have Resistance to a
  // damage type", "you teleport up to 30 feet", "sheds Bright Light", "a primal
  // being of creation". Stuk voor stuk één gewoon Engels woord. Elke naam van
  // twee woorden die er stond (Find Familiar, Chill Touch, Teleportation
  // Circle, Speak with Animals) was wél de spreuk.
  //
  // Wat we daarmee laten liggen is een handvol eenwoordsnamen (Druidcraft,
  // Thunderwave). Die blijven gewoon tekst, en wie er toch heen wil schrijft
  // `[[Druidcraft]]` — dat werkt al.
  async linkInProza(rootEl) {
    if (!rootEl || rootEl.dataset?.prozaGelinkt) return;
    if (!_all) await _load();
    if (!_prozaRe) {
      const namen = (_all || []).map(s => String(s.name || '').trim())
        .filter(n => n.split(/\s+/).length >= 2)
        .sort((a, b) => b.length - a.length);
      if (!namen.length) return;
      _prozaIdx = new Map(namen.map(n => [_spNorm(n), (_all || []).find(s => s.name === n)?.index]));
      // De apostrof komt in beide vormen voor (Melf's / Melf’s).
      const los = namen.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]"));
      _prozaRe = new RegExp(`\\b(${los.join('|')})\\b`, 'gi');
    }
    // Een tabel doet dit zelf (daar weet de kolomkop wát er staat), en in een
    // knop of een link zetten we geen tweede knop.
    const OVERSLAAN = 'a, button, code, pre, table, .sb-spell, .spreuk-verwijzing';
    const loper = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && !n.parentElement?.closest(OVERSLAAN))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    const knopen = [];
    while (loper.nextNode()) knopen.push(loper.currentNode);
    for (const knoop of knopen) {
      _prozaRe.lastIndex = 0;
      if (!_prozaRe.test(knoop.nodeValue)) continue;
      _prozaRe.lastIndex = 0;
      const stuk = document.createElement('span');
      stuk.innerHTML = knoop.nodeValue.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
        .replace(_prozaRe, (heel) => {
          const idx = _prozaIdx.get(_spNorm(heel));
          if (!idx) return heel;
          return `<button type="button" class="sb-spell" title="Open ${heel.replace(/"/g, '&quot;')} in het spreukenboek"
            onclick="event.stopPropagation();window.spreuken.open('${idx}')">${heel}</button>`;
        });
      knoop.parentNode.replaceChild(stuk, knoop);
    }
    if (rootEl.dataset) rootEl.dataset.prozaGelinkt = '1';
  },
  // Kan ook aangeroepen worden vanuit een kaartje, en dan is de bibliotheek nog
  // niet geladen — dus eerst laden, dan tonen.
  async open(index) {
    if (!_all) await _load();
    const s = (_all || []).find(x => x.index === index);
    if (!s) return;
    const ov = _ensureOverlay();
    _sluitAnim = null;   // vergroot() zet hem ná het openen opnieuw
    const schuifIn = window._schuif?.wissel(_VEL);
    ov.innerHTML = _detailHtml(s);
    ov.classList.add('active');
    schuifIn?.(); window.schetsen?.start(ov);
    // De gedeelde kiezer schrijft in een hidden input; hier is geen formulier,
    // dus hangen we er een bewaarfunctie aan. Weer weghalen doet het volgende
    // blok dat 'm claimt (of _fpOnChange = null bij het sluiten).
    window._fpOnChange = isDM() ? (v => window.spreuken.setFocus(v)) : null;
    window._fpTeken?.();
    if (isDM()) _wieLaden(s.index);
  },
  // Naam + school van een spreuk, voor chips op een kaartje.
  async info(indexen) {
    if (!_all) await _load();
    const set = new Set(indexen || []);
    // `damage` gaat mee sinds het spelersblad er een wapenrij uit wil maken:
    // 26 van de 70 cantrips dragen hem, en zonder dat veld moet dat scherm de
    // hele bibliotheek nog eens ophalen om "1d10 fire" te weten.
    return (_all || []).filter(s => set.has(s.index))
      .map(s => ({ index: s.index, name: s.name, level: s.level, school: _school(s), damage: s.damage || '' }));
  },
  // DM: eigen beschrijving bij een spreuk. Buiten Grisburgh komen de spreuken
  // kaal binnen (naam, niveau, school, tijden) en vult de DM de tekst zelf —
  // zie lib/bronnen.js.
  async saveTekst(index) {
    const ta = document.getElementById(`spreuk-eigen-${index}`);
    if (!ta) return;
    try {
      const r = await api.setSpreukTekst(index, ta.value);
      const s = (_all || []).find(x => x.index === index);
      if (s) { s.desc = r.desc; s._eigen = !!r.desc.length; }
      const st = document.getElementById(`spreuk-eigen-status-${index}`);
      if (st) st.textContent = r.desc.length ? '✓ Opgeslagen' : '✓ Gewist';
      setTimeout(() => window.spreuken.open(index), 700);
    } catch (e) {
      const st = document.getElementById(`spreuk-eigen-status-${index}`);
      if (st) st.textContent = 'Fout: ' + e.message;
    }
  },
  // Speler: vraag de DM om deze spreuk. Die beslist; pas na goedkeuren staat hij
  // in het boek. Zelfde weg als bij een voorwerp — het spreukenboek is net zo
  // goed administratie waar de DM over gaat. De DM zelf schrijft direct door.
  async addToBook(index, btn) {
    const charId = window.app?.state?.characterId;
    if (!charId || _myBook.has(index) || _wacht(index)) return;
    const s = (_all || []).find(x => x.index === index);
    if (!s) return;
    const payload = {
      index: s.index, name: s.name,
      level:  s.level || 0,
      school: _school(s),
      source: s.source || (_isHp() ? 'hp' : 'phb2024'),
      desc:   _desc(s),
      casting_time: s.casting_time || '',
      range:        s.range || '',
      duration:     s.duration || '',
      components:   _components(s),
      concentration: !!s.concentration || /concentration/i.test(String(s.duration || '')),
      ritual:        !!s.ritual,
      damage:        s.damage || '',
    };
    if (btn) btn.disabled = true;
    try {
      const r = await api.addPlayerSpell(charId, payload);
      if (r?.verzoek) {
        _verzoeken.push({ index, spellName: s.name, requesterId: charId });
        _markWachtend(index);
        window._showToast?.(`${icon('mail')} <em>${esc(s.name)}</em> aangevraagd bij de DM`, null, 4000);
      } else {
        _myBook.add(index);
        _markAdded(index);
      }
    } catch (e) {
      console.error('Spell aanvragen mislukt:', e);
      if (btn) btn.disabled = false;
    }
  },

  // De DM beslist over één verzoek. De lijst komt daarna via de socket terug,
  // zodat een tweede DM-scherm hem ook kwijt is.
  async verzoekAntwoord(reqId, akkoord) {
    try {
      await (akkoord ? api.approveSpellRequest(reqId) : api.rejectSpellRequest(reqId));
    } catch (e) {
      window._showToast?.(`${icon('x')} Lukte niet: ${esc(e.message)}`, null, 4000);
    }
  },

  // Door de socket gevoed: nieuwe lijst, balk opnieuw tekenen.
  setVerzoeken(lijst) {
    _verzoeken = Array.isArray(lijst) ? lijst : [];
    const host = document.getElementById('spreuk-verzoeken');
    if (host) host.innerHTML = _verzoekenBalkHtml();
  },
  // Tik op een tegel: dicht → open (op het blad waar je zoekterm staat),
  // open → het volgende blad.
  tegel(index) {
    const s = (_all || []).find(x => x.index === index);
    if (!s) return;
    if (_openId !== index) {
      const vorige = _openId;
      _openId = index;
      const q = (window._normSearch || (x => String(x || '').toLowerCase()))(_filters.q || '');
      const bladen = _bladen(s);
      const k = q ? bladen.findIndex(b => b.tekst && window._normSearch(b.tekst).includes(q)) : -1;
      _blad[index] = k > 0 ? k : 0;
      _herteken([vorige, index]);
      setTimeout(() => document.querySelector(`#spreuk-grid .tegel[data-sleutel="${CSS.escape(index)}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 360);
      return;
    }
    this.naar(index, ((_blad[index] || 0) + 1) % _bladen(s).length);
  },
  async naar(index, k) {
    const el = document.querySelector(`#spreuk-grid .tegel--open[data-sleutel="${CSS.escape(index)}"]`);
    const s = (_all || []).find(x => x.index === index);
    if (!el || !s) return;
    const bladen = _bladen(s);
    const vorige = _blad[index] || 0;
    _blad[index] = Math.max(0, Math.min(bladen.length - 1, k));
    if (_blad[index] === vorige) return;
    const wissel = () => {
      const blad = el.querySelector('.tegel-blad');
      blad.dataset.soort = bladen[_blad[index]].soort;
      blad.innerHTML = _bladInhoud(s, bladen[_blad[index]]); window.schetsen?.start(blad);
      el.querySelectorAll('.tegel-punt').forEach((p, j) => p.classList.toggle('is-aan', j === _blad[index]));
      el.setAttribute('aria-label', `${s.name}, blad ${_blad[index] + 1} van ${bladen.length}`);
    };
    if (window._tegelBlader) await window._tegelBlader(el, _blad[index] > vorige ? 1 : -1, wissel);
    else wissel();
  },
  dicht() { if (_openId) { const v = _openId; _openId = null; _herteken([v]); } },
  // Het spreukvenster groeit uit de tegel en krimpt er bij het sluiten weer in
  // — zolang het nog over déze spreuk gaat (je kunt erin doorbladeren).
  vergroot(index) {
    const tegel = () => document.querySelector(`#spreuk-grid .tegel[data-sleutel="${CSS.escape(index)}"]`);
    if (!window._tegelVensterUit) return this.open(index);
    // De sfeer volgt de **schadesoort**; heeft de spreuk er geen, dan zijn
    // school. Zo krijgt een Shield of een Invisibility ook iets, en is het
    // nooit zomaar hetzelfde deeltje voor alles.
    const s = (_all || []).find(x => x.index === index);
    const sfeer = window._kaartSfeerSleutel?.(`${s?.damage || ''} ${_school(s || {}) || ''}`) || '';
    window._tegelVensterUit(tegel, () => this.open(index),
      () => document.querySelector('#spreuk-detail-overlay [data-spreuk-index]')?.dataset.spreukIndex === index,
      { venster: '#spreuk-detail-overlay .spreuk-detail-card', waasSel: '#spreuk-detail-overlay',
        haak: (fn) => { _sluitAnim = fn; }, sfeer });
  },
  async close() {
    const anim = _sluitAnim; _sluitAnim = null;
    const wacht = anim?.();
    if (wacht) await wacht;
    const ov = document.getElementById('spreuk-detail-overlay');
    if (ov) {
      ov.classList.remove('active');
      // Leegmaken pas als hij uit beeld is, en alleen als er dan niets nieuws in staat.
      if (wacht) ov.innerHTML = ''; else window._overgang.dicht(ov, () => { ov.innerHTML = ''; });
    }
    window._fpOnChange = null;   // anders schrijft de volgende kiezer nog naar een spreuk
  },
  search(v)    { _filters.q = v; _zacht(); },
  setLvlBereik(welk, waarde, invoer) {
    const aanwezig = [...new Set((_all || []).map(s => Number(s.level) || 0))].sort((a, b) => a - b);
    Object.assign(_filters, window._lvlSchuifStap(welk, waarde, aanwezig, _filters));
    // Niet de hele filterbalk hertekenen zolang je sleept — zie `_lvlSchuifBij`.
    if (!window._lvlSchuifBij(invoer, { aanwezig, van: _filters.van, tot: _filters.tot, reset: 'window.spreuken.resetLvlBereik' })) _refreshFilterBar();
    _paintGrid();
  },
  resetLvlBereik() { _filters.van = null; _filters.tot = null; _refreshFilterBar(); _paintGrid(); },
  setKlasse(k) { _filters.klasse = k || null; _zacht(); },
  setSchool(sc) { _filters.school = sc || null; if (sc) _scholenOpen = true; _refreshFilterBar(); _zacht(); },
  toggleScholen() { _scholenOpen = !_scholenOpen; _refreshFilterBar(); },
  toggleEigenschap(welke) { _filters[welke] = !_filters[welke]; _refreshFilterBar(); _zacht(); },

  // ── Eigen spreuken (DM) ──
  nieuw() {
    const ov = _ensureOverlay();
    ov.innerHTML = _eigFormHtml(null);
    ov.classList.add('active');
  },
  bewerk(index) {
    const s = (_all || []).find(x => x.index === index);
    if (!s) return;
    const ov = _ensureOverlay();
    ov.innerHTML = _eigFormHtml(s);
    ov.classList.add('active');
  },
  async eigenOpslaan(index) {
    const body = _eigLees();
    const st = document.getElementById('eig-status');
    if (!body.name) { if (st) st.textContent = 'Geef de spreuk een naam.'; return; }
    if (st) st.textContent = 'Opslaan…';
    try {
      const bewaard = index ? await api.eigenSpreukOpslaan(index, body) : await api.eigenSpreukNieuw(body);
      _all = null;                       // lijst opnieuw ophalen: de spreuk is nieuw of veranderd
      await _load();
      _paintGrid();
      _refreshFilterBar();
      window.spreuken.open(bewaard.index);
    } catch (e) {
      if (st) st.textContent = 'Mislukt: ' + (e.message || 'onbekende fout');
    }
  },
  async verwijder(index) {
    const s = (_all || []).find(x => x.index === index);
    if (!confirm(`"${s?.name || 'Deze spreuk'}" verwijderen?\n\nHij verdwijnt uit de bibliotheek. Spelers die hem in hun boek hebben houden hun kopie.`)) return;
    await api.eigenSpreukWeg(index);
    _all = null;
    await _load();
    window.spreuken.close();
    _paintGrid();
    _refreshFilterBar();
  },
  // Toggle "Alleen mijn klasse" (speler) — herrendert filterrij + grid, geen herfetch.
  // Met een vooringestelde zeef binnenkomen — de level-up stuurt een speler
  // hierheen om zijn nieuwe cantrip of een spreuk van een pas geopend niveau te
  // kiezen. Werkt vóór én na het tekenen van de sectie: staat de lijst er nog
  // niet, dan blijft de stand klaar tot `renderSpreuken` eraan toekomt.
  zetFilter(o = {}) {
    const stand = {
      q: '', school: null, ritual: false, concentratie: false,
      // Van buitenaf (de level-up wijst naar één niveau) komt één getal; dat
      // is een bereik van dat niveau tot zichzelf.
      van: (o.level === 0 || o.level) ? o.level : null,
      tot: (o.level === 0 || o.level) ? o.level : null,
      klasse: o.klasse || null,
      mijnKlasse: !o.klasse,
    };
    if (!_container || !_container.querySelector('#spreuk-grid')) { _wachtendFilter = stand; return; }
    Object.assign(_filters, stand);
    _refreshFilterBar();
    _paintGrid();
  },
  toggleMijnKlasse() {
    _filters.mijnKlasse = !_filters.mijnKlasse;
    if (_filters.mijnKlasse) _filters.klasse = null; // handmatige klasse-keuze resetten
    _refreshFilterBar();
    _zacht();
  },
  // Toont/verbergt de focus-hint afhankelijk van of er een afbeelding is.
  // Of er een afbeelding is, blijkt pas als hij geladen is (of 404't): de url is
  // altijd hetzelfde pad. Dus staat de focuskiezer er wél, maar verborgen tot
  // dat antwoord binnen is.
  _imgReady(ok) {
    const blok = document.getElementById('spreuk-focus-blok');
    if (blok) blok.hidden = !ok;
  },
  // DM: kies/upload een afbeelding voor deze spreuk via de mediabibliotheek.
  setImage(index, naam) {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      type: 'afbeelding',
      suggestedName: (naam || 'spreuk').toLowerCase().replace(/\s+/g, '-'),
      onSelect: async (srcId) => {
        // Deze fetch werd niet nagekeken: mislukte hij, dan ving `catch` niets
        // (een 403 of 404 is geen exception) en schreef `console.error` in een
        // venster dat niemand openheeft. Je drukte op OK en er gebeurde niets —
        // zonder dat de app ook maar íéts zei. Nu wordt elk antwoord gelezen.
        try {
          // Via `api` en niet als kale fetch: dan gaat de campagne uit de
          // adresbalk mee. Zonder dat viel de server terug op de sessie, en
          // belandde een upload in de ene campagne terwijl deze kopieerslag in
          // de andere zocht — "Bronbestand niet gevonden" terwijl het bestand
          // er wel degelijk was.
          await api.copyFile(`spell-img-${index}`, srcId);
          const dimg = document.getElementById('spreuk-detail-img');
          if (dimg) {
            // Ook het laden van het beeld zelf kan mislukken (een formaat dat
            // sharp niet omzet). Dan hoort dát gezegd te worden, niet een stil
            // leeg vlak.
            dimg.classList.remove('is-on');
            dimg.onerror = () => window._showToast?.('De afbeelding is opgeslagen maar kan niet getoond worden.');
          }
          // Eén aanroep voor álle plekken die dat id tonen: het detailbeeld, het
          // kaartje in het raster én de focuskiezer. Die laatste hield anders
          // het oude beeld vast, zodat je het vorige beeld zat bij te stellen.
          window._beeldVerversen?.(`spell-img-${index}`);
          _paintGrid();
          // **Het venster opnieuw tekenen.** De focuskiezer stond verborgen
          // tot het detailbeeld zijn `onload` gaf; bij een vers geüpload
          // bestand kwam die soms later dan deze regel, en dan bleef de knop
          // *Focuspunt bijstellen* weg tot je het kaartje opnieuw opende.
          // Opnieuw tekenen met het nieuwe beeld erin klopt altijd, ongeacht
          // hoe snel de server klaar was.
          window.spreuken.open(index);
          window._showToast?.('Afbeelding geplaatst.');
        } catch (e) {
          window._showToast?.('Afbeelding instellen mislukt: ' + (e.message || e));
        }
      },
    });
  },
  // Het focuspunt van een spreukafbeelding. Wordt aangeroepen door de gedeelde
  // kiezer (`window._fpOnChange`), niet meer door een klik op de afbeelding
  // zelf — die rekende met de verkeerde aanname én zag er anders uit dan de
  // kiezer op een kaartje. Bewaren gaat meteen: dit staat niet in een
  // formulier met een opslaanknop.
  async setFocus(focus) {
    const img = document.getElementById('spreuk-detail-img');
    const index = img?.dataset.index;
    if (!index) return;
    img.style.objectPosition = focus;
    clearTimeout(this._focusTimer);
    await new Promise(r => { this._focusTimer = setTimeout(r, 350); });   // niet bij elke sleepstap schrijven
    try {
      await fetch(`/api/meta/spell-image-focus/${index}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ focus }),
      });
      // Client-side meta bijwerken zodat kaartjes het focuspunt overnemen
      const meta = window.app?.state?.meta;
      if (meta) { meta.spellImageFocus = meta.spellImageFocus || {}; meta.spellImageFocus[index] = focus; }
      const cardImg = document.querySelector(`.spreuk-card-img[src^="/api/files/spell-img-${index}"]`);
      if (cardImg) cardImg.style.objectPosition = focus;
    } catch (e) { console.error('Focuspunt opslaan mislukt:', e); }
  },
};
