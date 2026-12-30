// De kaarten van de wereld: één kaart op het hele scherm, met de plekken die je
// kent. Schuiven en zoomen staat in doek.js, de lijst en de namen in plekken.js.
import { api } from './api.js?v=336';
import { maakDoek, midden } from './doek.js?v=1';
import * as pl from './plekken.js?v=1';

const isDM  = () => window.app.isDM();
const icon  = (...a) => window.icon(...a);
const esc   = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const $ = (id) => document.getElementById(id);
let MAPS = [], currentMapIdx = 0, mapPins = [], allLocaties = [], _availableForPin = [];
let _doek = null, _vlieg = null, _zet = null, _q = '', _lijstOpen = false, _maten = new Map(), _namenKlok = 0;
const _kaart = () => MAPS[currentMapIdx];
const _fout = (e) => window._showToast?.(`${icon('x')} ${esc(e.message || 'Er ging iets mis')}`, null, 5000);

export function queueFlyTo(locId) { _vlieg = locId; }

// Houdt window._pinnedLocIds bij — gebruikt door render-campagne.js om de kaartknop te tonen
function _syncPinnedSet() { window._pinnedLocIds = new Set(mapPins.filter(p => !p.pending).map(p => p.locId)); }

// Ingebouwde kaart: een vaste src. Anders het losse imageId (mediabibliotheek)
// of, voor oudere kaarten, het map-id zelf.
const _mapImgSrc = (map) => map.src || api.fileUrl(map.imageId || map.id);

async function _haalPlekken() {
  [mapPins, allLocaties] = await Promise.all([api.mapPins(_kaart().id), api.listEntities('locaties')]);
  _syncPinnedSet();
  _availableForPin = isDM() ? allLocaties.filter(l => !mapPins.some(p => p.locId === l.id)) : await api.availableLocations(_kaart().id).catch(() => []);
}

export async function renderKaart(container, openId) {
  const el = container || $('section-kaart');
  MAPS = await api.listMaps();
  // Geen kaarten is geen kaart. Vroeger sprong hier Grisburghs stadskaart in
  // als vangnet — met de naam van de andere campagne eronder.
  if (!MAPS.length) { el.innerHTML = _legeStaat(); $('map-leeg-add')?.addEventListener('click', _openMapAdder); return; }
  if (openId) { const i = MAPS.findIndex(m => m.id === openId); if (i >= 0) currentMapIdx = i; }
  if (currentMapIdx >= MAPS.length) currentMapIdx = 0;
  await _haalPlekken();
  _doek?.weg(); _zet = null; _q = ''; _lijstOpen = false; _maten.clear();
  el.innerHTML = _opbouw(); _bind(); _renderPins(); _lijst();
}

// Alleen de spelden opnieuw ophalen en tekenen: zoom en uitsnede blijven staan.
// Levert `false` op als de kaartenlijst zelf veranderd is (kaart erbij, hernoemd
// of weg) — dan is een volledige hertekening wél nodig.
export async function verversPins() {
  if (!$('map-pins-layer') || !_kaart()) return false;
  const nieuw = await api.listMaps();
  const zelfde = nieuw.length === MAPS.length && nieuw.every((m, i) => m.id === MAPS[i].id && m.label === MAPS[i].label && m.src === MAPS[i].src && m.imageId === MAPS[i].imageId);
  if (!zelfde) { MAPS = nieuw; return false; }
  await _haalPlekken(); _renderPins(); _lijst();
  return true;
}

function _legeStaat() {
  return `
    <div class="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 p-8 text-center bg-room-bg">
      <div class="text-gold opacity-60">${icon('map', { cls: 'icon-lg' })}</div>
      <p class="text-ink-dim text-sm">${isDM()
        ? 'Deze campagne heeft nog geen kaart.'
        : 'De DM heeft nog geen kaart toegevoegd.'}</p>
      ${isDM() ? `<button id="map-leeg-add" class="text-xs bg-gold/20 hover:bg-gold/30 text-gold border border-gold/30 rounded px-3 py-1.5 transition font-cinzel">${icon('plus')} Kaart toevoegen</button>` : ''}
    </div>`;
}


function _opbouw() {
  const vol = document.body.classList.contains('kaart-fs-active'), knop = (id, i, t) => `<button type="button" id="${id}" class="map-mini-btn" title="${t}" aria-label="${t}">${icon(i)}</button>`;
  // De balk zweeft over de kaart: in de flow at hij hoogte op, en juist bij een
  // grote kaart wil je alles zien. Links waar je bent, rechts wat je doet.
  return `<div class="wk">
    <div class="wk-venster" id="wk-venster" tabindex="0" aria-label="${esc(_kaart().label)}">
      <div class="map-frame wk-kaart" id="map-wrapper"><img id="map-img" src="${_mapImgSrc(_kaart())}" alt="" draggable="false" onerror="this.style.opacity='0.2'">
        <div class="kaart-wolken" aria-hidden="true"><i></i><i></i><i></i></div><div id="map-pins-layer"></div></div>
    </div>
    <div class="wk-balk wk-balk--links map-toolbar-min">
      ${MAPS.length > 1 ? `<button type="button" id="wk-naam" class="wk-naam" aria-expanded="false" aria-controls="wk-kaarten">${icon('map')}<b>${esc(_kaart().label)}</b>${icon('chevron-right')}</button>` : `<span class="wk-naam">${icon('map')}<b>${esc(_kaart().label)}</b></span>`}
      <button type="button" id="wk-lijstknop" class="wk-lijstknop" aria-expanded="false" aria-controls="wk-lijst">${icon('map-pin')} Plekken</button></div>
    <div class="wk-kaarten" id="wk-kaarten" hidden>${MAPS.map((m, i) => `<button type="button" data-kaart="${i}"${i === currentMapIdx ? ' aria-current="true"' : ''}><b>${esc(m.label)}</b>${m.soort ? `<i>${esc(m.soort)}</i>` : ''}</button>`).join('')}</div>
    <div class="wk-balk wk-balk--rechts map-toolbar-min">${window._helpBtn?.('kaart') ?? ''}${vol ? `<button type="button" class="map-mini-btn map-mini-btn--sluit" title="Sluiten (Esc)" aria-label="Sluiten" onclick="window._closeKaartFullscreen()">${icon('x')}</button>` : ''}</div>
    <div class="wk-balk wk-balk--zoom map-toolbar-min">${knop('map-zoom-out', 'minus', 'Uitzoomen')}${knop('map-zoom-in', 'plus', 'Inzoomen')}${knop('map-zoom-fit', 'maximize-2', 'Hele kaart in beeld')}</div>
    <aside class="wk-lijst" id="wk-lijst" hidden></aside>
    <div class="wk-melding" id="wk-melding" hidden></div></div>`;
}

const _maat = () => { const i = $('map-img'); return i?.naturalWidth ? [i.naturalWidth, i.naturalHeight] : null; };
function _teken(s) {
  const w = $('map-wrapper'), i = $('map-img'); if (!w || !i) return;
  i.style.width = `${i.naturalWidth * s.z}px`; w.style.transform = `translate(${s.x}px, ${s.y}px)`;
  clearTimeout(_namenKlok); _namenKlok = setTimeout(_namen, 70);
}
// Een naam komt erbij zodra er plaats voor is. Zoom je in, dan zijn het er meer.
function _namen() {
  const m = _maat(), laag = $('map-pins-layer'); if (!m || !laag || !_doek) return;
  const z = _doek.stand.z, els = [...laag.querySelectorAll('.map-pin')];
  const lijst = els.map(el => { const id = el.dataset.pinId, p = mapPins.find(x => x.id === id); if (!_maten.has(id)) _maten.set(id, el.querySelector('.pin-label')?.offsetWidth || 0); return { x: p.x / 100 * m[0] * z, y: p.y / 100 * m[1] * z, b: _maten.get(id) }; });
  const aan = pl.namenPassen(lijst); els.forEach((el, i) => el.classList.toggle('is-naam', aan[i]));
}

function _bind() {
  const v = $('wk-venster'), img = $('map-img');
  _doek = maakDoek(v, { zet: _teken, maat: _maat, min: .1, max: 5, pak: _pakSpeld,
    ruimte: () => ({ rand: v.clientWidth < 640 ? 14 : 28, boven: 56, onder: v.clientWidth < 640 ? 56 : 0 }), dubbel: (e) => !_zet && !e.target.closest('.map-pin') });
  const begin = () => { if (!_maat()) return; _doek.passen(true); _namen(); if (_vlieg) { const id = _vlieg; _vlieg = null; _naarPlek(id); } };
  if (img.complete && img.naturalWidth) begin(); else img.addEventListener('load', begin, { once: true });
  $('map-zoom-in').onclick = () => _doek.zoom(1.5); $('map-zoom-out').onclick = () => _doek.zoom(1 / 1.5); $('map-zoom-fit').onclick = () => _doek.passen();
  $('wk-lijstknop').onclick = () => _lijstZet(!_lijstOpen);
  const menu = $('wk-kaarten'), naam = $('wk-naam'), dicht = () => { menu.hidden = true; naam?.setAttribute('aria-expanded', 'false'); };
  if (naam?.matches('button')) naam.onclick = () => { menu.hidden = !menu.hidden; naam.setAttribute('aria-expanded', String(!menu.hidden)); };
  menu.onclick = (e) => { const b = e.target.closest('[data-kaart]'); if (!b) return; dicht(); if (+b.dataset.kaart === currentMapIdx) return; window._kaartWissel?.(MAPS[+b.dataset.kaart].id); };
  v.addEventListener('pointerdown', dicht);
  v.addEventListener('click', (e) => {
    if (_zet) { const m = _maat(), [x, y] = _doek.punt(e), px = x / m[0] * 100, py = y / m[1] * 100; if (px >= 0 && px <= 100 && py >= 0 && py <= 100) _plaats(px, py); return; }
    const el = e.target.closest('.map-pin'); if (el) _open(el.dataset.locId);
  });
  // Escape sluit eerst wat er over de kaart heen ligt, dan pas de kaart.
  window._kaartEsc = () => { if (!$('wk-venster')) return false; if (_zet) _zetStop(); else if (!menu.hidden) dicht(); else if (_lijstOpen) _lijstZet(false); else return false; return true; };
  $('wk-lijst').addEventListener('click', _lijstKlik);
  $('wk-lijst').addEventListener('input', (e) => { if (e.target.id === 'wk-zoek') { _q = e.target.value; $('wk-rijen').innerHTML = _rijen(); } });
}

// Het venster van een plek komt over de kaart te liggen; sluiten brengt je terug
// op dezelfde plek op de kaart.
function _open(locId) {
  const p = mapPins.find(x => x.locId === locId);
  if (!isDM() && p?.visibility === 'vague') { window._showToast?.('Jullie weten dat hier iets is, maar nog niet wat.', null, 3500); return; }
  if (!isDM() && p?.pending) { window._showToast?.('Je DM moet deze plek nog goedkeuren.', null, 3500); return; }
  window._openDetail('locaties', locId);
}
function _naarPlek(locId) {
  const p = mapPins.find(x => x.locId === locId), m = _maat(); if (!p || !m) return;
  const [w, h] = _doek.doos(), smal = w < 640, z = Math.max(_doek.stand.z, Math.min(1.2, Math.max(.55, _doek.stand.z * 1.6)));
  const s = midden(w, smal && _lijstOpen ? h * .5 : h, p.x / 100 * m[0], p.y / 100 * m[1], z, 40);
  if (!smal && _lijstOpen) s.x += 151;                              // de lijst dekt de linkerkant af
  _doek.naar(s);
  const el = $('map-pins-layer').querySelector(`[data-loc-id="${CSS.escape(locId)}"]`); if (el) { el.classList.add('pin-fly-highlight'); setTimeout(() => el.classList.remove('pin-fly-highlight'), 2800); }
}

// ── Spelden ──
function _renderPins() {
  const laag = $('map-pins-layer'); if (!laag) return;
  const ik = window.app?.state?.characterId;
  laag.innerHTML = mapPins.map(p => {
    const loc = allLocaties.find(l => l.id === p.locId); if (!loc && !p.pending) return '';
    const vis = p.visibility || 'visible', vaag = vis === 'vague' && !p.pending;
    const teken = vaag ? '?' : (loc?.data?.icon || window._locIcoon?.(loc?.data?.locType) || icon('map-pin'));
    const naam = p.locName || loc?.name || '';
    return `<div class="map-pin${vis === 'vague' ? ' map-pin-vague' : ''}${vis === 'hidden' ? ' map-pin-hidden' : ''}${p.pending ? ' map-pin-pending' : ''}" style="left:${p.x}%;top:${p.y}%" data-pin-id="${esc(p.id)}" data-loc-id="${esc(p.locId)}">
      <div class="pin-icon">${teken}</div><div class="pin-needle"></div>${vaag && !isDM() ? '' : `<div class="pin-label">${esc(naam)}</div>`}</div>`;
  }).join('');
  _maten.clear(); _namen();
  window._leven?.spelden(laag, `${location.pathname}:${ik || 'dm'}:${_kaart()?.id}`);
}
/** De DM versleept elke speld, een speler alleen zijn eigen voorstel. Met een vinger houd je hem eerst even vast. */
function _pakSpeld(e) {
  const el = e.target.closest('.map-pin'), p = el && mapPins.find(x => x.id === el.dataset.pinId); if (!p || _zet) return null;
  if (!isDM() && !(p.pending && p.placedBy === window.app?.state?.characterId)) return null;
  const van = { x: p.x, y: p.y };
  return { houd: true, op: () => el.classList.add('pin-dragging'),
    beweeg(dx, dy) { const m = _maat(), z = _doek.stand.z, k = (v) => Math.max(0, Math.min(100, v)); el.classList.add('pin-dragging'); p.x = k(van.x + dx / (m[0] * z) * 100); p.y = k(van.y + dy / (m[1] * z) * 100); el.style.left = `${p.x}%`; el.style.top = `${p.y}%`; },
    los(bewogen) { el.classList.remove('pin-dragging'); if (!bewogen) return; _namen(); api.updateMapPin(p.id, { x: p.x, y: p.y }).catch(e2 => { Object.assign(p, van); _renderPins(); _fout(e2); }); } };
}

// ── De lijst met plekken ──
const _rijen = () => pl.rijenHtml({ pins: mapPins, locaties: allLocaties, vrij: _availableForPin, dm: isDM(), q: _q, icoon: (l) => window._locIcoon?.(l?.data?.locType) || icon('map-pin') });
function _lijst() {
  const wacht = isDM() ? mapPins.filter(p => p.pending).length : 0, knop = $('wk-lijstknop'); if (!knop) return;
  knop.innerHTML = `${icon('map-pin')} Plekken${wacht ? ` <span class="wk-wacht">${wacht}</span>` : ''}`;
  const l = $('wk-lijst'); l.hidden = !_lijstOpen; knop.setAttribute('aria-expanded', String(_lijstOpen)); if (!_lijstOpen) return;
  if ($('wk-rijen')) { $('wk-rijen').innerHTML = _rijen(); return; }
  l.innerHTML = `<div class="wk-lijst-kop"><label class="pk-zoek">${icon('search')}<input type="search" id="wk-zoek" aria-label="Zoek een plek" value="${esc(_q)}"></label><button type="button" class="map-mini-btn" data-doe="dicht" aria-label="Lijst sluiten">${icon('x')}</button></div><div id="wk-rijen">${_rijen()}</div>`;
}
function _lijstZet(aan) { _lijstOpen = aan; if (!aan) { $('wk-lijst').innerHTML = ''; _q = ''; } _lijst(); }
async function _lijstKlik(e) {
  const b = e.target.closest('[data-doe]'); if (!b) return;
  const id = b.dataset.id, p = mapPins.find(x => x.id === id), wis = () => { mapPins = mapPins.filter(x => x.id !== id); };
  try {
    if (b.dataset.doe === 'dicht') return _lijstZet(false);
    if (b.dataset.doe === 'naar') return _naarPlek(b.dataset.loc);
    if (b.dataset.doe === 'zet') return _zetBegin(b.dataset.loc);
    if (b.dataset.doe === 'goed') { await api.approveMapPin(id); delete p.pending; delete p.placedBy; delete p.placedByName; }
    if (b.dataset.doe === 'weg') { if (!confirm(p?.pending ? `Het voorstel van ${p.placedByName || 'een speler'} afwijzen?` : `${p?.locName || 'Deze plek'} van de kaart halen? Het kaartje zelf blijft bestaan.`)) return; await api.deleteMapPin(id); wis(); }
    await _haalPlekken(); _renderPins(); _lijst();
  } catch (x) { _fout(x); }
}

// ── Een plek op de kaart zetten: eerst kiezen welke, dan aantikken waar ──
function _zetBegin(locId) {
  const l = _availableForPin.find(x => x.id === locId); if (!l) return; _zet = l;
  if (window.innerWidth < 700) _lijstZet(false);
  $('wk-venster').classList.add('is-zetten'); const m = $('wk-melding'); m.hidden = false;
  m.innerHTML = `<span>Tik aan waar <b>${esc(l.name)}</b> ligt.</span><button type="button" class="dm-btn dm-btn-ghost dm-btn-sm">Stoppen</button>`; m.querySelector('button').onclick = _zetStop;
}
function _zetStop() { _zet = null; $('wk-venster')?.classList.remove('is-zetten'); const m = $('wk-melding'); if (m) m.hidden = true; }
async function _plaats(x, y) {
  const l = _zet; _zetStop();
  try { await api.createMapPin({ locId: l.id, x, y, mapId: _kaart().id }); window._hoor?.('prikker'); await _haalPlekken(); _renderPins(); _lijst(); if (!isDM()) window._showToast?.(`${icon('map-pin')} Voorgesteld aan je DM.`, null, 3500); } catch (e) { _fout(e); }
}

// ── DM: kaart toevoegen ──
// De +-knop in de galerij komt hier binnen.
export function nieuweKaart() { _openMapAdder(); }

function _openMapAdder() {
  // Hetzelfde venster als "Kaart bewerken" en "Nieuwe dungeonkaart": het
  // gedeelde modal van de app, met vervagende achtergrond. Dit blokje gebruikte
  // `.pin-placer-popup` — het kleine zwevende bakje van de locatiekiezer — en
  // dan krijg je voor twee keer hetzelfde soort formulier twee verschillende
  // vensters.
  window._kaartAddThumb = null;
  window.app.openModal('Nieuwe kaart', '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="dm-form-row">
        <label class="dm-form-label" for="map-add-label">Naam</label>
        <input id="map-add-label" class="dm-input" placeholder="Naam van de kaart…">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="map-add-desc">Beschrijving</label>
        <textarea id="map-add-desc" class="dm-input" rows="2" placeholder="Korte omschrijving voor op het kaartje…"></textarea>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="map-add-soort">Soort</label>
        <select id="map-add-soort" class="dm-input" style="max-width:170px">
          <option value="">— geen —</option>
          ${(window.KAART_SOORTEN || []).map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}
        </select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Afbeelding</label>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" id="map-add-pick" style="justify-content:flex-start">
          ${icon('image')} <span id="map-add-file-name">Kies of upload een afbeelding…</span>
        </button>
      </div>
      <div class="dm-feature-row" style="margin-top:6px">
        <button class="dm-btn dm-btn-primary" id="map-add-confirm">${icon('plus')} Toevoegen</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
      </div>
    </div>`);
  document.getElementById('map-add-label')?.focus();

  document.getElementById('map-add-pick').addEventListener('click', () => {
    const naamHint = (document.getElementById('map-add-label').value || '').trim().toLowerCase().replace(/\s+/g, '-');
    window.mediaPicker.open({
      type: 'afbeelding',
      suggestedName: naamHint ? `${naamHint}-kaart` : 'kaart',
      onSelect: (fileId) => {
        window._kaartAddThumb = fileId;
        const naam = document.getElementById('map-add-file-name');
        if (naam) naam.textContent = 'Afbeelding gekozen';
      },
    });
  });

  document.getElementById('map-add-confirm').addEventListener('click', async () => {
    const veld  = document.getElementById('map-add-label');
    const label = veld.value.trim();
    if (!label) { veld.classList.add('dm-input--err'); setTimeout(() => veld.classList.remove('dm-input--err'), 900); veld.focus(); return; }
    if (!window._kaartAddThumb) { alert('Kies een afbeelding.'); return; }
    try {
      const nieuweKaart = await api.createMap({ label, imageId: window._kaartAddThumb });
      const desc  = document.getElementById('map-add-desc')?.value.trim() || '';
      const soort = document.getElementById('map-add-soort')?.value || '';
      if ((desc || soort) && nieuweKaart?.id) {
        try { await api.updateMap(nieuweKaart.id, { description: desc, soort }); } catch { /* naam staat er al */ }
      }
      window.app.closeModal();
      await window._kaartVerversen?.();
    } catch (e) { alert('Fout: ' + e.message); }
  });
}
