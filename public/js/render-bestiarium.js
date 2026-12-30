/**
 * render-bestiarium.js — spelers-Bestiarium (feature #3).
 * Toont monsters op het kennisniveau van de groep, via de gedeelde renderStatblock.
 * De DM ziet alles + kan per monster het kennisniveau van de actieve groep cyclen,
 * het wezen bewerken (→ Meesterkamer) of verwijderen.
 *
 * De kaartjes gebruiken dezelfde `.entity-card`-opmaak als de archief-tabbladen:
 * accent-bar, portret met type-pill, hoek-knoppen (bewerken / verwijderen / niveau),
 * en een beschrijving-preview in de body.
 */

import { api } from './api.js?v=336';
import { renderStatblock } from './render-statblock.js?v=10';
import * as kb from './kaartenbak.js?v=3';

const esc  = s => window.app?.esc?.(s) ?? String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const icon = (...a) => window.icon(...a);

let _container = null;
let _data = { role: 'player', monsters: [] };
// Zoeken en filteren, zoals op de andere archief-tabbladen. `type` is de
// hoofdgroep van het creature type ("Humanoid (goblinoid)" → Humanoid), want
// daar denk je in; het haakje is een verbijzondering.
let _zoek = '';
let _type = null;
let _filterOpen = false;   // staat de trechter open? een gekozen type houdt hem open
// **Twee onafhankelijke assen.** Het creature type zegt wát een wezen is; de
// oproepbaarheid zegt hoe je eraan komt. Die tweede kwam uit het Heldenboek
// mee en is een eigen filter, niet een extra chip in dezelfde rij — anders
// kun je niet "alle Beasts die je kunt oproepen" vragen.
let _oproep = null;        // null = alles, 'alle' = alles wat oproepbaar is, of een soort

// Kennisniveaus, cyclend: Onbekend → Naam → Deels → Volledig → Onbekend.
const _NIV_ORDER  = ['', 'naam', 'deels', 'volledig'];
const _NIV_LETTER = { '': 'O', naam: 'N', deels: 'D', volledig: 'V' };
const _NIV_LABEL  = { '': 'Onbekend', naam: 'Naam', deels: 'Deels', volledig: 'Volledig' };

export async function renderBestiarium(container) {
  _container = container || document.getElementById('section-bestiarium');
  if (!_container) return;
  { const o = window._overgang; o.wacht(_container, o.skelet.kop() + o.skelet.tegels(12, 'bestiarium'), '.cards-grid'); }
  try { _data = await api.bestiarium(); }
  catch { _container.innerHTML = `<div class="best-wrap"><p class="best-err">Kon het bestiarium niet laden.</p></div>`; return; }
  _renderGrid();
}

const _hoofdType = (m) => String(m.statblock?.type || '').split(/[(,]/)[0].trim();

// Zelfde regels als bij de kaartjes: genormaliseerd, meerdere woorden, en hoe
// korter het woord hoe strenger. Naam eerst, dan de korte velden, dan de tekst.
function _score(m, tokens) {
  const norm = window._normSearch || (x => String(x || '').toLowerCase());
  const sb = m.statblock || {};
  const naam = norm(m.name);
  const meta = norm([sb.type, sb.size, sb.alignment, sb.cr != null ? `CR ${sb.cr}` : '',
                     _NIV_LABEL[m._niveau || '']].filter(Boolean).join(' '));
  const rest = norm([m.description, m.roddel || m._roddel, sb.traits, sb.actions,
                     sb.languages, sb.senses].filter(Boolean).join(' '));
  let totaal = 0;
  for (const t of tokens) {
    let best = 0;
    if (naam === t) best = 1000;
    else if (naam.startsWith(t)) best = 600;
    else if (t.length >= 2 && naam.includes(t)) best = 250;
    else if (t.length >= 2 && meta.includes(t)) best = 120;
    else if (t.length >= 3 && rest.includes(t)) best = 60;
    if (best === 0) return -1;
    totaal += best;
  }
  return totaal;
}

function _gefilterd(monsters) {
  const tokens = window._searchTokens?.(_zoek) || [];
  const scores = new Map();
  const uit = monsters.filter(m => {
    if (_type && _hoofdType(m) !== _type) return false;
    if (_oproep === 'alle' && !_isOproepbaar(m)) return false;
    if (_oproep && _oproep !== 'alle' && !_oproepVan(m).some(o => o.soort === _oproep)) return false;
    if (!tokens.length) return true;
    const sc = _score(m, tokens);
    if (sc < 0) return false;
    scores.set(m.id, sc);
    return true;
  });
  return tokens.length ? uit.sort((a, b) => scores.get(b.id) - scores.get(a.id)) : _groepen(uit).flatMap(g => g.items);
}

// Zelfde indeling als op de andere tabbladen (zie kaartenbak.js).
const _groepen = (lijst) => kb.indeel('bestiarium', window._kb.wijze('bestiarium'),
  lijst.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'nl', { sensitivity: 'base' })));
function _raster(lijst, dm) {
  const teken = (m) => _card(m, _data.monsters.indexOf(m), dm);
  if (!lijst.length) return `<p class="best-empty">Geen wezens gevonden.</p>`;
  if (_zoek || window._kb.wijze('bestiarium') === 'naam') return lijst.map(teken).join('');
  return _groepen(lijst).map((g, i) => kb.groepKop(g, i) + g.items.map(teken).join('')).join('');
}
const _strook = (lijst, dm) => kb.strook({ type: 'bestiarium', wijze: window._kb.wijze('bestiarium'), dm, groepen: _groepen(lijst), aantal: lijst.length, zoekt: !!_zoek });

// ── Wat roept dit wezen op? ────────────────────────────────────────────────
// Dit stond in het Heldenboek, achter een eigen deur (*Summons & Animal
// Forms*), met het bestiarium ernaast voor de statblokken. Twee secties voor
// één vraag — *"uiteindelijk gaat het om wezens met een stat block"* — dus de
// indeling is hierheen verhuisd en die deur is weg. Elk wezen draagt `oproep`:
// een lijst `{soort, geeft, boek}` van wat hem oproept, gezet door
// `scripts/oproepbaren-naar-bestiarium.js` en door de summon-route.
const OPROEP = [
  { v: 'spreuk',   label: 'Spreuk' },
  { v: 'feature',  label: 'Class feature' },
  { v: 'feat',     label: 'Feat' },
  { v: 'voorwerp', label: 'Voorwerp' },
  { v: 'eigen',    label: 'Van deze wereld' },
];
const _oproepVan = (m) => Array.isArray(m?.oproep) ? m.oproep : [];
const _isOproepbaar = (m) => _oproepVan(m).length > 0;
// Wat roept hem op, in woorden: "Find Familiar", of "Find Familiar · Wild
// Companion" als het er meer zijn. De náám van de spreuk, niet de soort —
// daar heb je als DM wat aan.
const _oproepTekst = (m) => _oproepVan(m).map(o => o.geeft).filter(Boolean).join(' \u00b7 ');

function _renderGrid() {
  const dm = _data.role === 'dm';
  const monsters = _data.monsters || [];
  // De typechips zitten achter de trechter, zoals de subtype-chips op de andere
  // tabbladen. De lijst is dus al nodig bij het bouwen van de kop.
  const _typen = [...new Set(monsters.map(_hoofdType).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'nl'));
  // Sectiekop in dezelfde stijl als de archief-tabbladen (section-banner).
  const head = `
    ${kb.kop({ ...window._kb.stand('bestiarium', _zoek), zoek: _zoek, woord: 'in bestiarium', invoer: 'window.bestiarium.zoek(this.value)', knoppen: `
      ${_typen.length >= 2 ? `<button class="sf-toggle-btn${_type ? ' sf-toggle-btn--active' : ''}"
        onclick="window.bestiarium.toonFilter()" title="Filter op creature type"><svg width="13" height="11" viewBox="0 0 13 11" fill="currentColor"><polygon points="0,0 13,0 8,5.5 8,11 5,11 5,5.5"/></svg></button>` : ''}
      ${window._helpBtn?.('bestiarium') ?? ''}
      <!-- De bibliotheek met een lijstje en niet met een boek: dat is het
           icoon van de hulpknop ernaast. -->
      ${dm ? `<button class="sbs-add-btn" onclick="window.bestiarium.openLibrary()"
        title="Naar de monsterbibliotheek in de Meesterkamer">${icon('clipboard-list')}</button>
      <button class="sbs-add-btn" onclick="window.bestiarium.nieuw()" title="Nieuw wezen">${icon('plus')}</button>` : ''}` })}`;

  if (!monsters.length) {
    _container.innerHTML = `${head}<div class="best-wrap">
      <p class="best-empty">${dm
        ? 'Nog geen wezens. Maak er een met <strong>Nieuw wezen</strong> hierboven.'
        : 'Nog niets ontdekt. Versla monsters in de strijd om hun geheimen te leren.'}</p>
    </div>`;
    return;
  }
  // Chips op de hoofdgroep van het creature type — hetzelfde gebaar als de
  // typechips op de andere tabbladen. Pas tonen als er iets te kiezen valt.
  const chips = _typen.length >= 2 ? `
    <div class="subtype-filter-bar${(_filterOpen || _type) ? '' : ' subtype-filter-bar--hidden'}">
      <button class="sf-chip${_type ? '' : ' sf-chip--active'}" onclick="window.bestiarium.filterType(null)">Alle</button>
      ${_typen.map(t => `<button class="sf-chip${_type === t ? ' sf-chip--active' : ''}"
        onclick="window.bestiarium.filterType('${escArg(t)}')">${esc(t)}</button>`).join('')}
    </div>` : '';

  // **De oproep-chips staan altijd open**, anders dan de typechips achter de
  // trechter: dit is de vraag waarvoor dit tabblad is samengevoegd, en een
  // filter dat je eerst moet opzoeken lost de "twee secties" niet op. Ze
  // tellen mee hoeveel er in dit gezichtsveld liggen, zodat een lege groep
  // niet als keuze blijft staan.
  const telOp = (soort) => monsters.filter(m => _oproepVan(m).some(o => o.soort === soort)).length;
  const soortenHier = OPROEP.map(o => ({ ...o, n: telOp(o.v) })).filter(o => o.n);
  const oproepbaar = monsters.filter(_isOproepbaar).length;
  const oproepChips = !oproepbaar ? '' : `
    <div class="best-oproepbalk">
      <span class="best-oproepkop">${icon('sparkles')} Op te roepen</span>
      <button class="sf-chip${_oproep ? '' : ' sf-chip--active'}"
        onclick="window.bestiarium.filterOproep(null)">Alles</button>
      <button class="sf-chip${_oproep === 'alle' ? ' sf-chip--active' : ''}"
        onclick="window.bestiarium.filterOproep('alle')">Op te roepen (${oproepbaar})</button>
      ${soortenHier.map(o => `<button class="sf-chip${_oproep === o.v ? ' sf-chip--active' : ''}"
        onclick="window.bestiarium.filterOproep('${escArg(o.v)}')">${esc(o.label)} (${o.n})</button>`).join('')}
    </div>`;

  const zichtbaar = _gefilterd(monsters);
  _container.innerHTML = `${head}${chips}${oproepChips}<div class="kb-strook">${_strook(zichtbaar, dm)}</div><div class="best-wrap">
    <div class="cards-grid tegel-raster grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">${_raster(zichtbaar, dm)}</div>
  </div>`;
  window._kb.laad().then(() => window._kb.kopBij('bestiarium', _container)).catch(() => {});
}

// Alleen de kaartjes opnieuw tekenen; het zoekveld houdt zo zijn cursor.
// (Deze functie sneuvelde bij het weghalen van de voetnoot onder het raster —
// waarmee zoeken én filteren stilletjes stuk waren.)
function _tekenKaarten() {
  const grid = _container?.querySelector('.cards-grid');
  if (!grid) return _renderGrid();
  const dm = _data.role === 'dm';
  const monsters = _data.monsters || [];
  const zichtbaar = _gefilterd(monsters);
  grid.innerHTML = _raster(zichtbaar, dm);
  const strook = _container.querySelector('.kb-strook');
  if (strook) strook.innerHTML = _strook(zichtbaar, dm);
}

// ── Tegels ────────────────────────────────────────────────────────────────
// Dezelfde drie standen als de andere archief-tabbladen (zie de toelichting bij
// TEGEL_TYPES in render-campagne.js): dicht (beeld + naam), open (2×2 met
// bladen) en het venster — hier het statblok, op het kennisniveau van de party.
// De beweging leent de hulpjes van daar: `_tegelFlip`, `_tegelBlader` en
// `_tegelVensterUit`.
let _openId = null;
const _blad = {};
const _BLAD_ICOON = { portret: 'image', gegevens: 'clipboard-list', beschrijving: 'book-open', roddel: 'beer' };

function _bladen(m, dm) {
  const sb = m.statblock || {};
  const niv = m._niveau || null;
  const bladen = [{ soort: 'portret', label: 'Portret' }];
  const rijen = [];
  if (sb.type) rijen.push(['Creature Type', sb.type]);
  if (sb.size) rijen.push(['Size', sb.size]);
  if (sb.alignment) rijen.push(['Alignment', sb.alignment]);
  if (sb.cr != null && sb.cr !== '') rijen.push(['Challenge', `CR ${sb.cr}`]);
  if (dm) rijen.push(['Kennis', _NIV_LABEL[niv || '']]);
  // **Waardoor je hem oproept hoort bij zijn gegevens**, net als zijn type en
  // zijn CR. Dit is wat de deur in het Heldenboek als enige vertelde; zonder
  // deze regel zou dat bij het samenvoegen verdwijnen.
  if (_isOproepbaar(m)) rijen.push(['Op te roepen met', _oproepTekst(m)]);
  if (rijen.length) bladen.push({ soort: 'gegevens', label: 'Gegevens', html: `
    ${m._bron === 'magizoo' ? `<div class="tegel-badges"><span class="card-subtype-badge">${icon('paw-print')} Magizoöloog</span></div>` : ''}
    <dl class="tegel-gegevens">${rijen.map(([k, v]) => `<div class="tegel-gegeven"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` });
  if (m.description) bladen.push({ soort: 'beschrijving', label: 'Beschrijving', tekst: m.description,
    html: `<div class="tegel-tekst"><p>${esc(m.description).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</p></div>` });
  // De roddel: de speler alleen als de party hem gehoord heeft, de DM altijd
  // (gedimd zolang hij nog niet gehoord is).
  const gehoord = dm ? !!m._roddelGehoord : !!m._roddel;
  const tekst = dm ? (m.roddel || '') : (m._roddel || '');
  if (tekst) bladen.push({ soort: 'roddel', label: 'Roddel', tekst,
    html: `<ul class="tegel-regels"><li class="tegel-regel${gehoord ? '' : ' tegel-regel--dicht'}"${gehoord ? '' : ' title="Nog niet gehoord door de party"'}>\u201e${esc(tekst)}\u201c</li></ul>` });
  return bladen;
}

// Een tegel is 3/4 en snijdt zijn plaat bij (`object-fit: cover`), en het
// portret op een tekstblad is een rondje van 26 px — daar valt van een brede
// plaat weinig over. Het focuspunt zegt wat er in beeld moet blijven; het stond
// bij een wezen nergens, terwijl een kaartje het al jaren heeft. Zelfde veld,
// zelfde naam: `imgFocus`.
const _focusStyle = (m) => (m.imgFocus ? ` style="object-position:${esc(m.imgFocus)}"` : '');

function _bladInhoud(m, b) {
  const sb = m.statblock || {};
  if (b.soort === 'portret') {
    const sub = [sb.size, sb.type].filter(Boolean).join(' ');
    return `<div class="tegel-naamband tegel-naamband--groot">
      <span class="card-name">${esc(m.name)}</span>
      ${sub ? `<span class="tegel-ondertitel">${esc(sub)}</span>` : ''}</div>`;
  }
  return `<div class="tegel-vel">
    <div class="tegel-vel-kop">${icon(_BLAD_ICOON[b.soort] || 'square')} ${esc(b.label)}<span class="tegel-vel-naam">${esc(m.name)}</span>
      ${m.imageId ? `<img class="tegel-vel-portret" src="${api.thumbUrl(m.imageId)}" alt=""${_focusStyle(m)} onerror="this.remove()">` : ''}</div>
    <div class="tegel-vel-tekst">${b.html}</div>
  </div>`;
}

// Wat de groep van dit wezen weet. **Vier treden, vier regels** — het was een
// letterknop die rondging, en dan moet je drie keer klikken om terug te komen
// en raad je wat de volgende stand wordt. Zelfde uitklapvenstertje als bij de
// zichtbaarheid van een kaartje; alleen zijn het hier vier standen met een
// letter in plaats van drie met een oogje.
function _dmKnoppen(m, { voet = false } = {}) {
  const niv = m._niveau || null;
  const nivKey = niv || 'onbekend';
  // Alleen in de voetbalk: een dichte tegel knipt zijn inhoud af, en dan valt
  // het paneel half weg. Daar blijft de letterknop dus rondgaan.
  if (!voet) {
    return `<div class="tegel-dm" onclick="event.stopPropagation()">
      <button class="best-card-niv best-card-niv--${nivKey}" title="Kennisniveau: ${_NIV_LABEL[niv || '']} — klik om te wisselen"
        onclick="window.bestiarium.cycleNiveau('${escArg(m.id)}', this)">${_NIV_LETTER[niv || '']}</button>
      <button title="Bewerken" onclick="window.bestiarium.edit('${escArg(m.id)}')">${icon('pencil')}</button>
      <button class="tegel-dm-weg" title="Verwijderen"
        onclick="window.bestiarium.del('${escArg(m.id)}','${escArg(m.name)}')">${icon('x')}</button>
    </div>`;
  }
  return `<div class="tegel-dm" onclick="event.stopPropagation()">
    <div class="tegel-zicht">
      <button class="best-card-niv best-card-niv--${nivKey} tegel-zicht-knop tegel-zicht-knop--letter"
        title="Wat de groep weet: ${_NIV_LABEL[niv || '']}"
        onclick="event.stopPropagation();window._tegelUitklap(this)">${_NIV_LETTER[niv || '']}</button>
      <div class="tegel-zicht-paneel" onclick="event.stopPropagation()">
        <div class="tegel-houding-kop">Kennisniveau</div>
        ${_NIV_ORDER.map(k => `<button type="button" class="tegel-zicht-rij${(niv || '') === k ? ' is-aan' : ''}"
          onclick="event.stopPropagation();window.bestiarium.zetNiveau('${escArg(m.id)}','${k}')">
          <span class="tegel-zicht-ico best-card-niv best-card-niv--${k || 'onbekend'}">${_NIV_LETTER[k]}</span>
          <span class="tegel-zicht-naam">${esc(_NIV_LABEL[k])}</span>
        </button>`).join('')}
      </div>
    </div>
    <button title="Bewerken" onclick="window.bestiarium.edit('${escArg(m.id)}')">${icon('pencil')}</button>
    ${voet ? '' : `<button class="tegel-dm-weg" title="Verwijderen"
      onclick="window.bestiarium.del('${escArg(m.id)}','${escArg(m.name)}')">${icon('x')}</button>`}
  </div>`;
}

function _card(m, i, dm) {
  const niv = m._niveau || null;
  const id = esc(m.id);
  const klassen = `entity-card tegel best-tegel${dm && !niv ? ' card-hidden' : ''}`;
  const beeld = `<span class="tegel-icoon" aria-hidden="true">${icon('skull')}</span>
    ${m.imageId ? `<img class="tegel-img" loading="lazy" src="${api.thumbUrl(m.imageId)}" alt=""${_focusStyle(m)}
      onerror="this.closest('.tegel')?.classList.add('no-img');this.remove()">` : ''}`;
  const klik = `onclick="window.bestiarium.tegel('${id}')"
    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.bestiarium.tegel('${id}')}"`;
  if (_openId !== m.id) {
    return `<div class="${klassen}${m.imageId ? '' : ' no-img'}" data-sleutel="${id}" role="button" tabindex="0" title="${esc(m.name)}" ${klik}>
      <div class="card-accent bar-bestiarium"></div>
      ${beeld}
      ${m._bron === 'magizoo' ? `<span class="best-bron-badge" title="Onderzocht door de Magizoöloog">${icon('paw-print')}</span>` : ''}
      <div class="tegel-naamband"><span class="card-name">${esc(m.name)}</span></div>
      ${dm ? _dmKnoppen(m) : ''}
    </div>`;
  }
  const bladen = _bladen(m, dm);
  const j = Math.min(_blad[m.id] || 0, bladen.length - 1);
  return `<div class="${klassen} tegel--open${m.imageId ? '' : ' no-img'}" data-sleutel="${id}" role="button" tabindex="0" ${klik}
    aria-label="${esc(m.name)}, blad ${j + 1} van ${bladen.length}">
    <div class="card-accent bar-bestiarium"></div>
    ${beeld}
    <div class="tegel-blad" data-soort="${bladen[j].soort}">${_bladInhoud(m, bladen[j])}</div>
    <div class="tegel-voet" onclick="event.stopPropagation()">
      <div class="tegel-punten">${window._tegelPijlHtml(-1, bladen.length)}${bladen.map((b, k) => `<button class="tegel-punt${k === j ? ' is-aan' : ''}"
        title="${esc(b.label)}" onclick="window.bestiarium.naar('${id}',${k})">${icon(_BLAD_ICOON[b.soort] || 'square')}</button>`).join('')}${window._tegelPijlHtml(1, bladen.length)}</div>
      ${dm ? _dmKnoppen(m, { voet: true }) : ''}
      <button class="tegel-knop" title="Het statblok" onclick="window.bestiarium.vergroot('${id}')">${icon('maximize-2')}</button>
      <button class="tegel-knop" title="Kleiner" onclick="window.bestiarium.dicht()">${icon('minimize-2')}</button>
    </div>
  </div>`;
}

// Het raster opnieuw tekenen, met beweging.
function _herteken(opts) {
  const grid = _container?.querySelector('.cards-grid');
  if (!grid || !window._tegelFlip) return _tekenKaarten();
  window._tegelFlip(grid, () => _tekenKaarten(), opts);
}

document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || !_openId) return;
  if (document.getElementById('modal-overlay')?.classList.contains('active')) return;
  window.bestiarium.dicht();
});

window.bestiarium = {
  // Wat deze kijker van het bestiarium mag zien (server filtert al), zodat het
  // globale zoeken erin kan zoeken zonder de sectie te openen.
  async alle() {
    if (!_data?.monsters?.length) { try { _data = await api.bestiarium(); } catch { return []; } }
    return _data.monsters || [];
  },
  // **Openen op naam.** Twee schermen wijzen hierheen: Wild Shape ("welke
  // beesten kun je worden") en een spreuk die iets oproept. Die kenden de
  // naam, niet het id — ze wezen vroeger naar de deur in het Heldenboek, en
  // sinds de wezens hier staan wijzen ze hierheen. Schakelt zelf naar de
  // sectie, want je komt van een ander scherm.
  async openOpNaam(naam) {
    const norm = (x) => String(x || '').trim().toLowerCase();
    if (window._sectieNu !== 'bestiarium') await window.app?.switchSection?.('bestiarium');
    if (!_data?.monsters?.length) { try { _data = await api.bestiarium(); } catch { /* laat staan */ } }
    const i = (_data?.monsters || []).findIndex(m => norm(m.name) === norm(naam));
    if (i < 0) { window._showToast?.(`${naam} staat niet in het bestiarium`); return; }
    this.open(i);
  },
  // Openen op id in plaats van op positie — het globale zoeken kent geen index.
  openId(id) {
    const i = (_data?.monsters || []).findIndex(m => m.id === id);
    if (i >= 0) this.open(i);
  },
  // Tik op een tegel: dicht → open (op het blad waar je zoekterm staat),
  // open → het volgende blad.
  tegel(id) {
    const m = (_data.monsters || []).find(x => x.id === id);
    if (!m) return;
    const dm = _data.role === 'dm';
    if (_openId !== id) {
      _openId = id;
      const q = (window._normSearch || (x => String(x || '').toLowerCase()))(_zoek || '');
      const bladen = _bladen(m, dm);
      const k = q ? bladen.findIndex(b => b.tekst && window._normSearch(b.tekst).includes(q)) : -1;
      _blad[id] = k > 0 ? k : 0;
      _herteken();
      setTimeout(() => _container?.querySelector(`.tegel[data-sleutel="${CSS.escape(id)}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 360);
      return;
    }
    this.naar(id, ((_blad[id] || 0) + 1) % _bladen(m, dm).length);
  },
  async naar(id, k) {
    const el = _container?.querySelector(`.tegel--open[data-sleutel="${CSS.escape(id)}"]`);
    const m = (_data.monsters || []).find(x => x.id === id);
    if (!el || !m) return;
    const bladen = _bladen(m, _data.role === 'dm');
    const vorige = _blad[id] || 0;
    _blad[id] = Math.max(0, Math.min(bladen.length - 1, k));
    if (_blad[id] === vorige) return;
    const wissel = () => {
      const blad = el.querySelector('.tegel-blad');
      blad.dataset.soort = bladen[_blad[id]].soort;
      blad.innerHTML = _bladInhoud(m, bladen[_blad[id]]);
      el.querySelectorAll('.tegel-punt').forEach((p, j) => p.classList.toggle('is-aan', j === _blad[id]));
    };
    if (window._tegelBlader) await window._tegelBlader(el, _blad[id] > vorige ? 1 : -1, wissel);
    else wissel();
  },
  dicht() { if (_openId) { _openId = null; _herteken(); } },
  vergroot(id) {
    const i = (_data.monsters || []).findIndex(x => x.id === id);
    if (i < 0) return;
    const tegel = () => _container?.querySelector(`.tegel[data-sleutel="${CSS.escape(id)}"]`);
    if (window._tegelVensterUit) window._tegelVensterUit(tegel, () => this.open(i));
    else this.open(i);
  },
  open(i) {
    const m = _data.monsters?.[i];
    if (!m) return;
    const dm = _data.role === 'dm';
    // DM ziet altijd volledig; speler op het server-bepaalde niveau (data is al gefilterd).
    const niveau = dm ? 'volledig' : (m._niveau || 'naam');
    const sb = m.statblock || {};
    const subtitle = [sb.size, sb.type, sb.alignment].filter(Boolean).join(' ');
    // De modalkop toont naam en ondertitel al; het statblock hoeft dat niet
    // te herhalen.
    window.app.openModal(m.name, subtitle, renderStatblock(m, { niveau, kop: false }));
    // Spreuknamen in het statblok klikbaar maken; de bibliotheek laadt lui.
    window.spreuken?.linkInDom?.(document.getElementById('m-body'));
    // Vegen en ← / → bladeren door de **gefilterde** lijst, net als bij de
    // kaartjes. `open(i)` telt in de volledige lijst; de buren zoeken we in wat
    // het raster op dit moment toont.
    window._bladerBron = (richting) => {
      const zichtbaar = _gefilterd(_data.monsters || []);
      const pos = zichtbaar.findIndex(x => x.id === m.id);
      const doel = zichtbaar[pos + richting];
      if (pos < 0 || !doel) return false;
      return this.openId(doel.id);
    };
  },
  // Cycle het kennisniveau: Onbekend → Naam → Deels → Volledig → Onbekend.
  // Rechtstreeks zetten, uit het uitklapvenstertje.
  async zetNiveau(monsterId, niveau) {
    const m = _data.monsters?.find(x => x.id === monsterId);
    if ((m?._niveau || '') === niveau) { document.querySelector('.tegel-zicht.is-open')?.classList.remove('is-open'); return; }
    try { await api.setBestiarium(monsterId, niveau || null); }
    catch { /* socket-event ververst alsnog */ }
    if (m) m._niveau = niveau || null;
    _tekenKaarten();
    window._showToast?.(`${m?.name || 'Dit wezen'}: de groep weet ${(_NIV_LABEL[niveau] || '').toLowerCase()}.`);
  },
  // De oude ronddraaiknop. Blijft bestaan voor wie hem nog aanroept.
  async cycleNiveau(monsterId, btnEl) {
    const m = _data.monsters?.find(x => x.id === monsterId);
    const cur = m?._niveau || '';
    const next = _NIV_ORDER[(_NIV_ORDER.indexOf(cur) + 1) % _NIV_ORDER.length];
    try { await api.setBestiarium(monsterId, next || null); }
    catch { /* socket-event ververst alsnog */ }
    if (m) m._niveau = next || null;
    // Het raster opnieuw: de letter, de gedimde stand en het gegevensblad
    // (daar staat het kennisniveau) lopen dan allemaal mee.
    _tekenKaarten();
  },
  // Bewerken gebeurt hier, in een venster met dezelfde editor als in de
  // Meesterkamer — je hoeft het tabblad niet meer te verlaten om een wezen bij
  // te schaven. De knop naar de bibliotheek blijft staan voor het overzicht
  // (aktes, paginering, SRD-import).
  edit(monsterId) { window.dmPanel?.monsterModal?.(monsterId); },
  nieuw()         { window.dmPanel?.monsterModal?.(); },
  toonFilter()    { _filterOpen = !_filterOpen; _renderGrid(); },
  naarPersonages() { try { window.app?.switchSection?.('personages'); } catch {} },
  // Naar de monsterbibliotheek (Meesterkamer → Monsters).
  openLibrary() {
    try { window.app?.switchSection?.('meesterkamer'); } catch {}
    setTimeout(() => { try { window.dmPanel?.switchTab?.('monsters'); } catch {} }, 140);
  },
  async del(monsterId, name) {
    if (!confirm(`"${name}" volledig uit de monsterbibliotheek verwijderen?`)) return;
    try { await api.deleteMonster(monsterId); } catch {}
    renderBestiarium();
  },
  zoek(v) { _zoek = v; _herteken({ zacht: true }); window._kb.kopBij('bestiarium', _container); },
  zoekterm: () => _zoek,
  zetZoek(v) { _zoek = v || ''; },
  treffers: (tokens) => (_data?.monsters || []).filter(m => _score(m, tokens) >= 0).length,
  groepen: () => _groepen(_gefilterd(_data.monsters || [])),
  filterType(t) {
    _type = t || null;
    _container?.querySelectorAll('.subtype-filter-bar .sf-chip').forEach(b => {
      b.classList.toggle('sf-chip--active', (b.textContent.trim() === (t || 'Alle')));
    });
    // De trechter kleurt mee: een actief filter mag niet onzichtbaar zijn als
    // je de chips weer dichtklapt.
    _container?.querySelector('.sf-toggle-btn')?.classList.toggle('sf-toggle-btn--active', !!_type);
    _herteken({ zacht: true });
  },
  // **Hertekent de hele kop**, niet alleen de kaartjes: de tellers achter de
  // chips ("Spreuk (33)") gaan over wat er in dit gezichtsveld ligt, en die
  // kloppen niet meer zodra je een andere groep kiest.
  filterOproep(v) { _oproep = v || null; _renderGrid(); },
  refresh() { if (_container && window.app?.state?.activeSection === 'bestiarium') renderBestiarium(); },
};
