// Het prikbord van de party: ophalen, slepen, draden spannen en bewaren. Hoe het
// eruitziet staat in prikbord.js, het schuiven en zoomen in doek.js.
import { api } from './api.js?v=334';
import { maakDoek, midden, past } from './doek.js?v=1';
import * as pk from './prikbord.js?v=1';

const icon = (...a) => window.icon(...a);
const src = (id) => api.thumbUrl(id);
const $ = (id) => document.getElementById(id);

let _bord = { nodes: [], edges: [] }, _sel = null, _van = null, _q = '', _doek = null, _sleept = false, _straks = false;
const _node = (id) => _bord.nodes.find(n => n.id === id), _edge = (id) => _bord.edges.find(e => e.id === id);
const _fout = (wat) => (e) => window._showToast?.(`${icon('x')} ${wat}: ${window.app.esc?.(e.message) ?? ''}`, null, 5000);

// ── Bewaren tijdens het typen ──────────────────────────────────────────────
// Elk veld heeft zijn eigen klok, met het id erbij. Dat was één klok die bij het
// aflopen keek welk kaartje er tóén openstond: tikte je binnen een seconde door,
// dan kwam je aantekening bij het volgende kaartje terecht.
const _wacht = new Map();
function _typ(soort, id, veld, waarde) {
  const ding = soort === 'edge' ? _edge(id) : _node(id); if (!ding) return;
  ding[veld] = waarde; if (veld === 'text') ding.entityName = null;
  const sleutel = `${soort}:${id}:${veld}`; clearTimeout(_wacht.get(sleutel)?.klok);
  const stuur = () => { _wacht.delete(sleutel); api.put(`/party-board/${soort}/${id}`, { [veld]: waarde }).catch(_fout('Bewaren mislukt')); };
  _wacht.set(sleutel, { klok: setTimeout(stuur, 700), stuur });
  _teken();
}
const _nuBewaren = () => { for (const w of [..._wacht.values()]) { clearTimeout(w.klok); w.stuur(); } };

export async function renderRelatiemap(houder) {
  const el = houder || $('section-relatiemap'); if (!el) return;
  if (_sleept && $('pk-venster')) { _straks = true; return; }        // niet onder je vinger vandaan hertekenen
  let nieuw; try { nieuw = await api.get('/party-board'); } catch (e) { el.innerHTML = `<div class="rel-error">Kon het prikbord niet laden: ${window.app.esc?.(e.message) ?? ''}</div>`; return; }
  if (_sleept && $('pk-venster')) { _straks = true; return; }
  // Wat je nu aan het typen bent, wint van wat de server nog niet weet.
  for (const k of _wacht.keys()) { const [soort, id, veld] = k.split(':'), was = soort === 'edge' ? _edge(id) : _node(id), w = (soort === 'edge' ? nieuw.edges : nieuw.nodes).find(x => x.id === id); if (was && w) w[veld] = was[veld]; }
  const anderBord = nieuw.groepId !== _bord.groepId, nieuwScherm = !$('pk-venster');
  _bord = nieuw; if (anderBord) { _sel = null; _van = null; _q = ''; }
  if (_sel && !_node(_sel) && !_edge(_sel)) _sel = null;
  if (nieuwScherm) _opbouw(el);
  _teken();
  if (nieuwScherm || anderBord) { _begin(); window._bord?.spanDraden($('pk-doek')); }
  // Typ je in het paneel, dan blijft het staan zoals het is.
  if (!$('pk-paneel')?.contains(document.activeElement) || !document.activeElement.matches('input, textarea')) _paneel();
}

function _opbouw(el) {
  _doek?.weg();
  el.innerHTML = `<div class="rel-toolbar">
      <div class="rel-toolbar-left"><span class="rel-toolbar-label">${icon('pin')} Prikbord</span>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pb.erbij()">${icon('plus')} Kaartje</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" id="pb-draadknop" onclick="window._pb.span()">${icon('link')} Draad</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pb.organogram()">${icon('landmark')} Organogram</button></div>
      <div class="rel-toolbar-right"><label class="pk-zoek">${icon('search')}<input type="search" id="pb-zoek" aria-label="Zoeken op het bord" oninput="window._pb.zoek(this.value)"></label>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pb.passend()" title="Alles in beeld" aria-label="Alles in beeld">${icon('maximize-2')}</button>
        ${window._helpBtn?.('prikbord') ?? ''}</div></div>
    <div class="pk-ruimte"><div class="pk-venster rel-canvas-wrap" id="pk-venster" tabindex="0" aria-label="Prikbord">
        <div class="pk-doek" id="pk-doek"><svg class="pk-draden" id="pk-draden" aria-hidden="true"></svg><div id="pk-labels"></div><div id="pk-kaarten"></div></div>
        <div class="pk-melding" id="pk-melding" hidden></div><div id="pk-leeg"></div></div>
      <aside class="pk-paneel" id="pk-paneel" hidden></aside></div>`;
  const v = $('pk-venster');
  _doek = maakDoek(v, { min: .25, max: 2.6, zet: (s) => { const d = $('pk-doek'); if (d) d.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`; }, pak: _pak,
    dubbel: (e) => { if (e.target.closest('.pk-kaart, .pk-label, .pk-draad')) return false; const [x, y] = _doek.punt(e); _nieuwBrief(x - pk.BREED / 2, y - 20); return false; } });
  v.addEventListener('click', (e) => {
    const k = e.target.closest('.pk-kaart'), d = e.target.closest('[data-draad]');
    if (_van !== null) { if (k) _spanNaar(k.dataset.id); else if (!d) _stopSpan(); return; }
    _kies(k ? (_sel === k.dataset.id ? null : k.dataset.id) : d ? d.dataset.draad : null);
  });
  v.addEventListener('keydown', (e) => { if (e.key === 'Escape' && _van !== null) { e.stopPropagation(); _stopSpan(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.pk-kaart')) { e.preventDefault(); e.target.click(); } });
}

function _teken() {
  const doek = $('pk-doek'); if (!doek) return;
  const zoekt = _q.trim(), over = (n) => zoekt && !pk.raak(_q, n, _bord.edges), d = pk.dradenHtml(_bord.edges, _bord.nodes, _sel);
  const had = document.activeElement?.closest?.('.pk-kaart')?.dataset.id;
  $('pk-draden').innerHTML = d.svg; $('pk-labels').innerHTML = d.briefjes;
  $('pk-kaarten').innerHTML = _bord.nodes.map(n => pk.kaartHtml(n, { sel: n.id === _sel, van: n.id === _van, dof: over(n), src })).join('');
  doek.classList.toggle('is-zoekend', !!zoekt);
  $('pk-leeg').innerHTML = _bord.nodes.length ? '' : pk.leegHtml();
  if (had) doek.querySelector(`.pk-kaart[data-id="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
}

function _paneel() {
  const p = $('pk-paneel'); if (!p) return;
  p.innerHTML = _sel ? pk.paneelHtml(_bord, _sel, { src }) : ''; p.hidden = !_sel;
}
function _kies(id) {
  _nuBewaren(); _sel = id; _teken(); _paneel(); if (!id) return;
  // Op een telefoon komt het paneel van onderen: schuif het kaartje erboven.
  const n = _node(id), [bw, bh] = _doek.doos(), s = _doek.stand; if (!n || !bw) return;
  const p = $('pk-paneel'), smal = bw < 640, w = bw - (smal ? 0 : p.offsetWidth), h = bh - (smal ? p.offsetHeight : 0);
  const x = s.x + (n.x + pk.BREED / 2) * s.z, y = s.y + (n.y + 70) * s.z;
  if (x < 60 || x > w - 60 || y < 60 || y > h - 60) _doek.naar(midden(w, h, n.x + pk.BREED / 2, n.y + 70, s.z));
}

// ── Beeld ──────────────────────────────────────────────────────────────────
const _hoog = (n) => $('pk-kaarten')?.querySelector(`[data-id="${CSS.escape(n.id)}"]`)?.offsetHeight || 150;
function _vak() { const v = pk.vak(_bord.nodes, _hoog), [w, h] = _doek.doos(); if (!v || !w) return null; const s = past(w, h, v.w, v.h, { rand: w < 640 ? 14 : 44, max: 1.15 }); return { v, w, h, s: { z: s.z, x: s.x - v.x * s.z, y: s.y - v.y * s.z } }; }
function _begin() {
  const b = _vak(); if (!b) { _doek.zet({ x: 0, y: 0, z: 1 }); return; }
  // Op een telefoon wordt een vol bord onleesbaar klein. Dan begin je liever dichterbij, in het midden.
  _doek.zet(b.s.z < .6 ? midden(b.w, b.h, b.v.x + b.v.w / 2, b.v.y + b.v.h / 2, .6) : b.s);
}

// ── Slepen ─────────────────────────────────────────────────────────────────
function _pak(e) {
  const el = e.target.closest('.pk-kaart'), n = el && _node(el.dataset.id); if (!n || _van !== null) return null;
  const van = { x: n.x, y: n.y };
  return {
    houd: true, op: () => { el.classList.add('is-op'); },
    beweeg(dx, dy) {
      _sleept = true; el.classList.add('is-op'); const z = _doek.stand.z; n.x = Math.round(van.x + dx / z); n.y = Math.round(van.y + dy / z);
      el.style.left = `${n.x}px`; el.style.top = `${n.y}px`; const d = pk.dradenHtml(_bord.edges, _bord.nodes, _sel); $('pk-draden').innerHTML = d.svg; $('pk-labels').innerHTML = d.briefjes;
    },
    los(bewogen) {
      _sleept = false; el.classList.remove('is-op');
      if (bewogen) { window._hoor?.('prikker'); api.put('/party-board/positions', { positions: { [n.id]: { x: n.x, y: n.y } } }).catch(_fout('Verplaatsen mislukt')); }
      if (_straks) { _straks = false; renderRelatiemap($('pk-venster')?.closest('.pk-ruimte')?.parentElement); }
    },
  };
}
/** Een ander verschoof een kaartje: het glijdt naar zijn nieuwe plek. */
export function kaartjeVerschoof({ groepId, positions } = {}) {
  if (groepId !== _bord.groepId || !$('pk-venster') || _sleept) return;
  for (const [id, p] of Object.entries(positions || {})) { const n = _node(id); if (n) { n.x = p.x; n.y = p.y; } }
  for (const [id, p] of Object.entries(positions || {})) { const el = $('pk-kaarten').querySelector(`[data-id="${CSS.escape(id)}"]`); if (el) { el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; } }
  const d = pk.dradenHtml(_bord.edges, _bord.nodes, _sel); $('pk-draden').innerHTML = d.svg; $('pk-labels').innerHTML = d.briefjes;
}

// ── Een draad spannen ──────────────────────────────────────────────────────
const _meld = (t) => { const m = $('pk-melding'); if (m) { m.hidden = !t; m.innerHTML = t ? `${t}<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._pb.span()">Stoppen</button>` : ''; } $('pb-draadknop')?.classList.toggle('is-aan', !!t); };
const _stopSpan = () => { _van = null; _meld(''); _teken(); };
function _span() {
  if (_van !== null) return _stopSpan();
  if (_bord.nodes.length < 2) return window._showToast?.('Een draad loopt tussen twee kaartjes. Prik er eerst nog een.', null, 4000);
  _van = _node(_sel) ? _sel : ''; if (_van) { _sel = null; _paneel(); }
  _meld(_van ? 'Tik het andere kaartje aan.' : 'Tik het eerste kaartje aan.'); _teken();
}
async function _spanNaar(id) {
  if (!_van) { _van = id; _meld('Tik het andere kaartje aan.'); _teken(); return; }
  if (_van === id) return _stopSpan();
  const van = _van, er = _bord.edges.find(e => (e.from === van && e.to === id) || (e.from === id && e.to === van)); _stopSpan();
  if (er) return _kies(er.id);                                       // die hangt er al
  try { const e = await api.post('/party-board/edge', { from: van, to: id, color: pk.TOUW[0] }); if (!_edge(e.id)) _bord.edges.push(e); _kies(e.id); $('pb-label')?.focus(); } catch (e) { _fout('Draad spannen mislukt')(e); }
}

// ── Erbij en eraf ──────────────────────────────────────────────────────────
function _plek() { const [w, h] = _doek.doos(), s = _doek.stand; return pk.vrijePlek(_bord.nodes, (w / 2 - s.x) / s.z - pk.BREED / 2, (h / 2 - s.y) / s.z - 70); }
async function _maak(wat, plek = _plek()) {
  try { const n = await api.post('/party-board/node', { ...wat, ...plek }); if (!_node(n.id)) _bord.nodes.push(n); window._hoor?.('prikker'); window.app.closeModal(); _kies(n.id); return n; } catch (e) { _fout('Prikken mislukt')(e); return null; }
}
async function _nieuwBrief(x, y) { if (_van !== null) return; const n = await _maak({ text: 'Nieuw briefje' }, { x: Math.round(x), y: Math.round(y) }); if (n) { const t = $('pb-text'); t?.focus(); t?.select(); } }

async function _erbij() {
  let alles = []; try { alles = await api.get('/party-board/entities'); } catch { /* dan alleen een briefje */ }
  const hangt = new Set(_bord.nodes.map(n => n.entityId)), lijst = alles.filter(e => !hangt.has(e.id));
  window.app.openModal('Iets op het bord prikken', '', `<div class="pk-kiezer"><button type="button" class="dm-btn dm-btn-ghost" id="pk-leegbrief">${icon('feather')} Een leeg briefje</button>
    <label class="pk-zoek pk-zoek--groot">${icon('search')}<input type="search" id="pk-zoek" aria-label="Zoek iets wat jullie kennen"></label><div class="pk-lijst" id="pk-lijst">${pk.kiezerRijen(lijst, '', src)}</div></div>`);
  $('pk-zoek').addEventListener('input', (e) => { $('pk-lijst').innerHTML = pk.kiezerRijen(lijst, e.target.value, src); });
  $('pk-zoek').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('pk-lijst').querySelector('.pk-rij')?.click(); });
  $('pk-lijst').addEventListener('click', (e) => { const r = e.target.closest('.pk-rij'); if (r) _maak({ entityId: r.dataset.id, entityType: r.dataset.type }); });
  $('pk-leegbrief').addEventListener('click', async () => { if (await _maak({ text: 'Nieuw briefje' })) { $('pb-text')?.focus(); $('pb-text')?.select(); } });
  if (!matchMedia('(hover: none)').matches) $('pk-zoek').focus();
}

async function _organogram() {
  let l = []; try { l = (await api.get('/party-board/entities')).filter(e => e.type === 'organisaties'); } catch { /* leeg */ }
  window.app.openModal('Organogram op het bord', '', `<div class="pk-lijst" id="pk-orgs">${l.length ? pk.kiezerRijen(l, '', src) : '<p class="pk-niets">Deze party kent nog geen organisaties.</p>'}</div>`);
  $('pk-orgs').addEventListener('click', async (e) => {
    const r = e.target.closest('.pk-rij'); if (!r) return;
    try { const u = await api.post('/party-board/organogram', { organisatieId: r.dataset.id }); window.app.closeModal(); window._showToast?.(`${icon('landmark')} ${u.leden} ${u.leden === 1 ? 'lid' : 'leden'} op het bord gezet`, null, 4000); await renderRelatiemap($('pk-venster')?.closest('.pk-ruimte')?.parentElement); window._pb.passend(); } catch (x) { _fout('Inladen mislukt')(x); }
  });
}

async function _weg() {
  const e = _edge(_sel), n = _node(_sel); if (!e && !n) return;
  const draden = n ? _bord.edges.filter(x => x.from === n.id || x.to === n.id).length : 0;
  if (!confirm(e ? 'Deze draad weghalen?' : `"${pk.naamVan(n)}" van het bord halen?${draden ? ` De ${draden === 1 ? 'draad' : `${draden} draden`} eraan ${draden === 1 ? 'gaat' : 'gaan'} mee.` : ''}${n.notes ? ' Jullie aantekening ook.' : ''}`)) return;
  try {
    await api.delete(`/party-board/${e ? 'edge' : 'node'}/${_sel}`); const id = _sel;
    _bord.edges = _bord.edges.filter(x => x.id !== id && x.from !== id && x.to !== id); _bord.nodes = _bord.nodes.filter(x => x.id !== id); _kies(null);
  } catch (x) { _fout('Weghalen mislukt')(x); }
}

window._pb = {
  kies: _kies, typ: _typ, span: _span, erbij: _erbij, organogram: _organogram, weg: _weg,
  passend() { const b = _vak(); if (b) _doek.naar(b.s); },
  zoek(q) { _q = q; _teken(); const r = q.trim() && _bord.nodes.filter(n => pk.raak(q, n, _bord.edges)); if (r?.length === 1) { const [w, h] = _doek.doos(); _doek.naar(midden(w, h, r[0].x + pk.BREED / 2, r[0].y + 70, Math.max(.9, _doek.stand.z))); } },
  open() { const n = _node(_sel); if (n?.entityId) window._openDetail(n.entityType, n.entityId); },
  touw(k) { _typ('edge', _sel, 'color', k); _paneel(); }, kleur(k) { _typ('node', _sel, 'kleur', k); _paneel(); },
};
