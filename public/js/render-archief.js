import { api } from './api.js?v=336';
import * as av from './avontuur.js?v=1';

// icon() helper is defined globally in app.js; grab a local alias for template use.
const icon = (...a) => window.icon(...a);

// Track shift key globally — more reliable than event.shiftKey in inline handlers
window._shiftHeld = false;
document.addEventListener('keydown', e => { if (e.key === 'Shift') window._shiftHeld = true; });
document.addEventListener('keyup',   e => { if (e.key === 'Shift') window._shiftHeld = false; });

let logboekSearch = '';
let _logboekOpen = null;            // welke akte (of 'genade' / 'ontdekt') er openligt
let _logboekCache = null;
let _logboekActiveTab = 'verslagen'; // 'verslagen' | 'quests'
let archiefData = { logEntries: [], sessieLog: [] };
// Documenten zijn kaartjes; het Logboek heeft ze alleen nog nodig om ze per
// akte te tonen en om namen in chips aanklikbaar te maken.
let _documenten = [];
// Wat er in een akte langskwam, komt uit het regie-script van die akte. De
// server filtert elke lijst al op wat deze party mag zien, dus wat hier
// binnenkomt is per definitie onthuld — er is geen tweede zichtbaarheidstoets
// nodig, en een kaartje dat de party niet kent valt er vanzelf uit.
let _akteKaartjes = {};    // { personages: [...], locaties: [...], ... }
let _akteDungeons = [];
let meta = null;

// ── Regie-script state per akte ──
let _scriptPickerState = {}; // { [ch]: { mode: null|'image'|'entity'|'encounter', entityType, entityQuery, entities, encounters } }
let _scriptSoundOpen   = new Set();  // script-item-ids met geopende geluidskiezer
let _scriptScenesCache = undefined;  // ambiance-scènes (lazy geladen)

// Lazy proxies — window.app isn't set yet when ES modules evaluate
const $ = (...a) => window.app.$(...a);
const isDM = () => window.app.isDM();
const esc = (...a) => window.app.esc(...a);
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const escJS = (...a) => window.app.escJS(...a);
const mdToHtml = (...a) => window.app.mdToHtml(...a);
const openModal = (...a) => window.app.openModal(...a);
const closeModal = (...a) => window.app.closeModal(...a);
const openLightbox = (...a) => window.app.openLightbox(...a);

// Navigeer vanuit een naam-chip naar het bijbehorende kaartje of document
const FIELD_TO_SECTION = { npcs: 'personages', locs: 'locaties', orgs: 'organisaties', items: 'voorwerpen' };
const FIELD_TO_TYPE    = { npcs: 'personages', locs: 'locaties', orgs: 'organisaties', items: 'voorwerpen' };

window._archiefLinkClick = async (field, name) => {
  const type = FIELD_TO_TYPE[field];
  if (!type) return;
  let list = [];
  try { list = await api.listEntities(type); } catch { return; }
  const entity = list.find(e => e.name === name);
  if (!entity) return;

  // Huidige context opslaan als back-item zodat de terugknop werkt
  const currentDocId    = window._currentArchiefDocId;
  if (currentDocId) {
    window._modalHistory?.push({ type: 'archief', id: currentDocId });
  } else if (window._currentDetailId) {
    window._modalHistory?.push({ tab: window._currentDetailTab, id: window._currentDetailId });
  }

  // Terugknop zichtbaar maken (history is net gevuld)
  const backBtn = document.getElementById('m-back');
  if (backBtn) backBtn.classList.remove('hidden');
  window._openDetail?.(type, entity.id, true /* isBack=true zodat history niet nogmaals wordt opgebouwd */);
};

function _sortKey(name) {
  return (name || '').replace(/^(de|het|'t)\s+/i, '').trim();
}

const _FMT_KLEUREN = [
  { naam: 'rood',   hex: '#e05555' },
  { naam: 'groen',  hex: '#5aaa6a' },
  { naam: 'blauw',  hex: '#5b8fd4' },
  { naam: 'goud',   hex: '#c4a840' },
  { naam: 'paars',  hex: '#a070cc' },
  { naam: 'oranje', hex: '#e08840' },
  { naam: 'grijs',  hex: '#888888' },
];

function fmtToolbar(id) {
  const kleurOpties = _FMT_KLEUREN.map(k =>
    `<option value="${k.naam}" style="background:#1a1410;color:${k.hex}">${k.naam}</option>`
  ).join('');
  return `<div class="fmt-toolbar">
    <button type="button" title="Vet (Ctrl+B)" onclick="window._fmt('${id}','**')"
      class="fmt-btn fmt-btn-b">B</button>
    <button type="button" title="Cursief (Ctrl+I)" onclick="window._fmt('${id}','*')"
      class="fmt-btn fmt-btn-i">I</button>
    <button type="button" title="Onderstreept" onclick="window._fmt('${id}','__')"
      class="fmt-btn fmt-btn-u">U</button>
    <button type="button" title="Doorhalen" onclick="window._fmt('${id}','~~')"
      class="fmt-btn fmt-btn-s">S</button>
    <button type="button" title="Markering" onclick="window._fmt('${id}','==')"
      class="fmt-btn fmt-btn-mark">▌</button>

    <button type="button" title="Kleine kapitalen" onclick="window._fmt('${id}','^')"
      class="fmt-btn fmt-btn-sc">Sc</button>
    <div class="fmt-toolbar-sep"></div>
    <div class="fmt-kleur-wrap">
      <select class="fmt-kleur-select" id="fmt-kleur-${id}"
        onchange="window._fmtKleurSelect('${id}', this)">
        <option value="">Kleur…</option>
        ${kleurOpties}
      </select>
      <span class="fmt-kleur-dot" id="fmt-kleur-dot-${id}"></span>
    </div>
    <div class="fmt-toolbar-sep"></div>
    <button type="button" title="Horizontale lijn" onclick="window._fmtHr('${id}')"
      class="fmt-btn fmt-btn-hr">—</button>
    <!-- Helemaal rechts: dit maakt niets op, het laat alleen zien hoe het
       eruitkomt. -->
    <button type="button" title="Voorbeeld — hoe het eruitkomt"
      onclick="window._fmtVoorbeeld('${id}', this)"
      class="fmt-btn fmt-btn-oog">${window.icon('eye')}</button>
  </div>`;
}

// ── Ontdekt ─────────────────────────────────────────────────────────────────
// Heette "Ontdekt in <campagnetitel>". Die titel is wel campagne-eigen
// (`meta.appTitle`), maar hij noemt de campagne — niet de wereld — en de
// meters tellen het hele archief, ook wat buiten die plek ligt. "Ontdekt"
// alleen klopt dus beter én leest korter.
// Stond op het Party-tabblad, boven de portretten van je medespelers. Dat is de
// verkeerde vraag op de verkeerde plek: deze meters gaan over het **archief**
// (hoeveel kaartjes ken je al), niet over wie er met je meeloopt. Hier staat
// het naast de tijdlijn van wat er gebeurd is — en dát is hetzelfde verhaal.
const _ONTDEK_RIJEN = [
  { key: 'personages',   label: 'Personages',   ic: 'user' },
  { key: 'locaties',     label: 'Locaties',     ic: 'castle' },
  { key: 'organisaties', label: 'Organisaties', ic: 'landmark' },
  { key: 'voorwerpen',   label: 'Voorwerpen',   ic: 'package' },
  { key: 'documenten',   label: 'Documenten',   ic: 'scroll-text' },
  // Zegeningen, eden, vloeken en factiegunsten telden mee onder Voorwerpen,
  // en dat waren er 98 van de 249 — een meter die vooral zei hoeveel zegeningen
  // je nog niet had. Ze staan sinds 8 okt 2026 in het Heldenboek en hebben nu
  // ook hier hun eigen regel: wat de wereld je geeft, niet wat je vindt.
  // Kort gehouden: "Zegeningen & gunsten" liep over twee regels terwijl elke
  // andere meter er één heeft. Een gunst is een zegening van een factie; het
  // woord dekt ze allebei.
  { key: 'zegeningen',   label: 'Zegeningen',   ic: 'sparkles' },
  // Het bestiarium telde de route al mee, maar het stond niet in de lijst —
  // terwijl het een eigen archief-tabblad is en precies zo werkt.
  { key: 'bestiarium',   label: 'Bestiarium',   ic: 'paw-print' },
];

async function _ontdekBlokHtml() {
  let data;
  try { data = await api.ontdekkingen(); } catch { return ''; }
  if (!data) return '';
  const rows = _ONTDEK_RIJEN.map(c => {
    const d = data[c.key];
    if (!d || !d.totaal) return '';        // categorie zonder kaartjes verbergen
    const pct = Math.round((d.ontdekt / d.totaal) * 100);
    const af  = d.ontdekt >= d.totaal;
    return `<div class="ontdek-meter${af ? ' ontdek-meter--vol' : ''}">
      <span class="ontdek-meter-icon">${icon(c.ic)}</span>
      <span class="ontdek-meter-label">${c.label}</span>
      <div class="ontdek-bar"><div class="ontdek-bar-fill" style="width:${pct}%"></div></div>
      <span class="ontdek-meter-count">${d.ontdekt} / ${d.totaal}</span>
    </div>`;
  }).join('');
  if (!rows.trim()) return '';
  return `<div class="logboek-ontdek"><div class="ontdek-meters">${rows}</div></div>`;
}

export function initArchief() {}

export async function renderLogboek() {
  const container = $('#section-logboek');

  // Eerst de vorm van wat er komt; een ander tabblad begint bovenaan.
  if (!container.querySelector('#logboek-tab-content')) {
    container.innerHTML = `<div id="logboek-tab-content" class="flex-1 overflow-y-auto">${window._overgang?.skelet.regels?.(6) ?? ''}</div>`;
  }
  // Sync active tab from global (set by dropdown in app.js or socket-handler)
  if (window._logboekActiveTab) _logboekActiveTab = window._logboekActiveTab;

  try {
    archiefData = await api.listArchief();
    _documenten = await api.listEntities('documenten').catch(() => []);
    const [_p, _l, _o, _v, _d] = await Promise.all([
      api.listEntities('personages').catch(() => []),
      api.listEntities('locaties').catch(() => []),
      api.listEntities('organisaties').catch(() => []),
      api.listEntities('voorwerpen').catch(() => []),
      api.listDungeons().catch(() => []),
    ]);
    _akteKaartjes = { personages: _p, locaties: _l, organisaties: _o, voorwerpen: _v, documenten: _documenten };
    _akteDungeons = _d || [];
    meta = window.app.state.meta;
  } catch { /* empty */ }

  const allEntries = archiefData.sessieLog || [];
  const visibleEntries = isDM() ? allEntries : allEntries.filter(e => e.visible);
  const hk = meta?.hoofdstukken || {};

  _logboekCache = { allEntries: visibleEntries, hk };

  const tabContent = container.querySelector('#logboek-tab-content');
  if (!tabContent) return;
  if (tabContent.dataset.tab !== _logboekActiveTab) { tabContent.scrollTop = 0; tabContent.dataset.tab = _logboekActiveTab; }

  if (_logboekActiveTab === 'quests') {
    tabContent.style.cssText = '';
    await _renderPrikbord(container);
    return;
  }

  if (_logboekActiveTab === 'prikbord') {
    tabContent.style.cssText = 'flex:1; min-height:0; overflow:hidden; display:flex; flex-direction:column;';
    tabContent.innerHTML = `<div id="pb-relatiemap-container" style="flex:1;display:flex;flex-direction:column;overflow:hidden;min-height:0;"></div>`;
    const { renderRelatiemap } = await import('./render-relatiemap.js?v=64');
    await renderRelatiemap(document.getElementById('pb-relatiemap-container'));
    return;
  }

  // Verslagen. Wie net een aantekening typt houdt zijn cursor: dan tekenen we zodra hij klaar is.
  tabContent.style.cssText = '';
  const bezig = document.activeElement;
  if (bezig?.dataset?.notitie && tabContent.contains(bezig)) { bezig.addEventListener('blur', () => renderLogboek(), { once: true }); return; }
  const cursor = bezig?.id === 'av-zoek' ? bezig.selectionStart : null;
  tabContent.innerHTML = `<div class="av-log"><nav class="av-inhoud" id="av-inhoud" aria-label="Wat er in het logboek staat"></nav><article class="av-blad" id="av-blad"></article></div>`;
  _logboekHerteken(true);
  if (cursor !== null) { const z = document.getElementById('av-zoek'); z?.focus(); z?.setSelectionRange(cursor, cursor); }
}

const _logEchte = (e) => !_isBeelddrager(e);
/** De rijen van de inhoud, de laatste akte voorop. */
function _logboekRijen() {
  const { allEntries, hk } = _logboekCache;
  const cv = archiefData.chapterVisibility?.[window._activeGroupId] || {};
  return av.volgorde(allEntries.filter(_logEchte).map(e => e.hoofdstuk || '_'), hk).map(key => {
    const a = hk[key] || {};
    return { key, num: a.num ?? null, titel: a.title || 'Losse verslagen', dag: a.dag || '', dicht: isDM() && cv[key] === false };
  });
}

function _logboekInhoudHtml(rijen) {
  const slagen = _genadeslagen(_logboekCache.allEntries, _logboekCache.hk);
  return av.inhoudHtml({ rijen, open: _logboekOpen, zoek: logboekSearch, hulp: window._helpBtn?.('logboek') ?? '', extra: rijen.length ? [
    ...(slagen.length ? [{ key: 'genade', naam: 'Genadeslagen', icoon: 'swords', n: slagen.length }] : []),
    // Alleen voor de DM: een totaal vertelt een speler hoeveel er nog verborgen is.
    ...(isDM() ? [{ key: 'ontdekt', naam: 'Ontdekt', icoon: 'compass' }] : [])] : [] });
}

window._logboekSearch = (q) => { logboekSearch = q; _logboekHerteken(); };
// Op een telefoon is de inhoud ingeklapt tot één knop met de naam van de akte.
window._logboekInhoud = (aan) => {
  const el = document.getElementById('av-inhoud'); if (!el) return;
  const open = el.classList.toggle('is-open', aan);
  el.querySelector('.av-wissel')?.setAttribute('aria-expanded', open);
};
window._logboekNaar = (key, verslag) => {
  _logboekOpen = key; logboekSearch = '';
  window._logboekInhoud(false);
  _logboekHerteken(true);
  const doel = verslag && document.getElementById(`av-v-${verslag}`);
  if (doel) doel.scrollIntoView({ block: 'start' });
  else document.getElementById('logboek-tab-content')?.scrollTo?.(0, 0);
  document.getElementById('av-blad')?.animate?.([{ opacity: .2, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200, easing: 'ease-out' });
};
const _fotosVan = (e) => _normImages(e.images || []).filter(f => isDM() || f.visible !== false);
window._logboekFoto = (id, i) => {
  const e = (archiefData.sessieLog || []).find(x => x.id === id); if (!e) return;
  window.app.openLightboxAt(_fotosVan(e).map(f => ({ src: api.fileUrl(f.id), title: f.caption || e.korteSamenvatting || '' })), i);
};
window._logboekFotoOog = async (sessieId, imgId, tonen) => {
  try { await window._toggleImageVisible(sessieId, imgId, tonen); _logboekHerteken(); }
  catch (e) { window._showToast?.('Niet gelukt: ' + e.message); }
};

// ── Genadeslagen ────────────────────────────────────────────────────────────
// Elke "How do you want to do this?" die iemand beschreef, bij elkaar: de zaal
// van de laatste klappen. Ze staan ook in hun eigen gevechtsverslag, maar daar
// lees je ze één voor één; hier lees je ze als de verhalen die de party na
// afloop aan elkaar vertelt. Afgeleid uit de verslagen, dus geen tweede opslag
// — en wat een party niet mag zien (een verslag van een andere groep) staat er
// ook hier niet in. Zonder een enkele beschrijving staat er niets.
function _genadeslagen(entries, hk) {
  const slagen = [];
  for (const e of entries) {
    if (e?.soort !== 'gevecht') continue;
    for (const m of (e.gevecht?.momenten || [])) {
      if (m?.soort === 'hwywtdt' && m.tekst) slagen.push({ ...m, datum: av.datum(e.datum), akte: hk[e.hoofdstuk]?.title || '', gevecht: e.gevecht?.naam || '' });
    }
  }
  return slagen.reverse();                                  // de nieuwste eerst
}
function _genadeslagenHtml(slagen) {
  const portret = (id, ic) => id
    ? `<span class="gs-portret" style="background-image:url('${api.thumbUrl(id)}')"></span>`
    : `<span class="gs-portret gs-portret--leeg">${icon(ic)}</span>`;
  return `
      <div class="gs-lijst">
        ${slagen.map(m => `
          <figure class="gs-kaart">
            <div class="gs-duo">${portret(m.spelerBeeld, 'user')}<span class="gs-slash"></span>${portret(m.doelBeeld, 'skull')}</div>
            <blockquote class="gs-quote">&ldquo;${esc(m.tekst)}&rdquo;</blockquote>
            <figcaption class="gs-cite">
              <b>${esc(m.speler || '')}</b> over ${esc(m.doel || '')}
              <span class="gs-waar">${esc([m.akte, m.datum].filter(Boolean).join(' · '))}</span>
            </figcaption>
          </figure>`).join('')}
      </div>`;
}

// Welke kolom je op een smal scherm ziet. Op een breed scherm staan ze allemaal
// naast elkaar en doet dit niets.
let _prikbordKolom = null;
const _prikbordSmal = () => window.innerWidth <= 760;

window._prikbordNaar = (key) => {
  _prikbordKolom = key;
  const bord = document.querySelector('.prikbord');
  if (bord) bord.dataset.kolom = key;
  document.querySelectorAll('.prikbord-strip-knop').forEach((b) => {
    const aan = b.dataset.naar === key;
    b.classList.toggle('is-actief', aan); b.setAttribute('aria-selected', aan);
    if (aan) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
};

window._prikbordStap = (richting) => {
  if (!_prikbordSmal()) return;                 // breed scherm: alles staat er al
  const knoppen = [...document.querySelectorAll('.prikbord-strip-knop')];
  const i = knoppen.findIndex(b => b.classList.contains('is-actief'));
  const doel = knoppen[i + richting];
  if (doel) doel.click();
};

// Slepen op het missiebord. De statussen zijn de kolommen, dus een missie
// verplaatsen is een `status`-wijziging en verder niets — dezelfde route als de
// →-knop gebruikt.
//
// **Ook naar Aangevraagd**, sinds 25 nov 2026. Die kolom nam eerst niets aan:
// daar zet een spéler iets neer (`POST /quests/:id/aanvragen`), en een missie
// die de DM erin sleepte zou "aangevraagd" heten zonder dat iemand iets
// gevraagd had. Maar vragen gebeurt net zo goed **aan tafel** — iemand zegt het
// hardop en de DM legt het vast. De route stond dat allang toe; alleen het bord
// hield hem tegen, en dan moest de DM de omweg via de editor nemen.
function _prikbordSlepen(bord) {
  if (!bord) return;
  let sleep = null;                       // { id, van }

  bord.addEventListener('dragstart', (e) => {
    const kaart = e.target?.closest?.('.quest-card');
    if (!kaart) return;
    sleep = { id: kaart.dataset.qid, van: kaart.closest('.prikbord-col')?.dataset.status };
    kaart.classList.add('quest-card--sleept');
    // Sommige browsers starten geen drag zonder data; de tekst zelf gebruiken we niet.
    try { e.dataTransfer.setData('text/plain', sleep.id); e.dataTransfer.effectAllowed = 'move'; } catch {}
  });

  bord.addEventListener('dragend', () => {
    bord.querySelectorAll('.quest-card--sleept').forEach(k => k.classList.remove('quest-card--sleept'));
    bord.querySelectorAll('.prikbord-col--doel').forEach(k => k.classList.remove('prikbord-col--doel'));
    sleep = null;
  });

  bord.addEventListener('dragover', (e) => {
    const kolom = e.target?.closest?.('.prikbord-col');
    if (!sleep || !kolom) return;
    const status = kolom.dataset.status;
    if (status === sleep.van) return;   // geen preventDefault = geen drop
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    bord.querySelectorAll('.prikbord-col--doel').forEach(k => { if (k !== kolom) k.classList.remove('prikbord-col--doel'); });
    kolom.classList.add('prikbord-col--doel');
  });

  bord.addEventListener('dragleave', (e) => {
    const kolom = e.target?.closest?.('.prikbord-col');
    // `dragleave` vuurt ook bij het oversteken van een kindelement; alleen
    // opruimen als de muis de kolom écht verlaat.
    if (kolom && !kolom.contains(e.relatedTarget)) kolom.classList.remove('prikbord-col--doel');
  });

  bord.addEventListener('drop', async (e) => {
    const kolom = e.target?.closest?.('.prikbord-col');
    if (!sleep || !kolom) return;
    e.preventDefault();
    const status = kolom.dataset.status;
    const id = sleep.id;
    sleep = null;
    if (!id || !status) return;
    try { await api.updateQuest(id, { status }); await renderLogboek(); }
    catch (err) { alert('Verplaatsen mislukt: ' + err.message); }
  });
}

async function _renderPrikbord(container) {
  const dm = isDM(), hk = meta?.hoofdstukken || {};
  const [quests, pers, orgs, fact] = await Promise.all([
    api.listQuests().catch(() => []), Promise.resolve(_akteKaartjes.personages || []), Promise.resolve(_akteKaartjes.organisaties || []),
    api.getFacties().then(r => r.facties || []).catch(() => [])]);
  const bodyEl = container.querySelector('#logboek-tab-content');
  if (!bodyEl) return;
  const bij = (q) => {
    const g = q.geverId && [...pers, ...orgs].find(e => e.id === q.geverId);
    return { akte: hk[q.chapter]?.title ? `Akte ${hk[q.chapter].num} · ${hk[q.chapter].title}` : '', gever: g ? { naam: g.name, src: api.thumbUrl(g.id) } : null,
      factie: fact.find(f => f.id === q.factieId)?.naam || '' };
  };
  const cols = av.kolommen(quests, dm);
  if (!cols.some(c => c.key === _prikbordKolom)) _prikbordKolom = 'actief';
  bodyEl.innerHTML = av.missiebordHtml({ quests, dm, kolom: _prikbordKolom, bij, hulp: window._helpBtn?.('missies') ?? '' });

  // Vegen tussen de kolommen; `_prikbordStap` kijkt zelf of het scherm smal is.
  const bord = bodyEl.querySelector('.prikbord');
  window._veegNavigatie?.(bord, { vorige: () => window._prikbordStap(-1), volgende: () => window._prikbordStap(1), toetsen: false });
  // Bewust HTML5-drag: de browser regelt het sleepbeeld, het scrollen en de cursor. Een vinger start
  // nooit een drag, en daarom staat er ook een knop op elk briefje.
  if (dm) _prikbordSlepen(bord);
  window._bord?.hang(bord);
  const strip = bodyEl.querySelector('.prikbord-strip'), knop = strip?.querySelector('.is-actief');
  if (knop) strip.scrollLeft = knop.offsetLeft - strip.offsetLeft - (strip.clientWidth - knop.offsetWidth) / 2;

  const zoek = (id) => quests.find(x => x.id === id);
  window._questNew  = (status) => _openQuestModal(null, status);
  window._questOpen = (id) => {
    const q = zoek(id); if (!q) return;
    if (dm) _openQuestModal(q); else openModal(q.title, 'Missie', av.missieHtml(q, bij(q)));
  };
  window._questStap = async (id) => {
    const naar = av.STAP[zoek(id)?.status]?.naar; if (!naar) return;
    try { await api.updateQuest(id, { status: naar }); await renderLogboek(); }
    catch (e) { window._showToast?.('Niet gelukt: ' + e.message); }
  };
  window._questDelete = async (id) => {
    if (!confirm(`Missie "${zoek(id)?.title || ''}" verwijderen? Hij verdwijnt bij alle party's.`)) return;
    try { await api.deleteQuest(id); closeModal(); await renderLogboek(); }
    catch (e) { window._showToast?.('Niet gelukt: ' + e.message); }
  };
  window._questVraag = async (id, knop) => {
    knop.disabled = true;
    try { await api.missieAccepteer(id); closeModal(); window._showToast?.('Aangevraagd. Je hoort het zodra de DM hem gunt.'); await renderLogboek(); }
    catch (e) { knop.disabled = false; window._showToast?.(e.message); }
  };
}

async function _openQuestModal(existingQuest, defaultStatus = 'verborgen') {
  document.getElementById('quest-modal-overlay')?.remove();
  const hk = meta?.hoofdstukken || {};
  const chOptions = Object.entries(hk)
    .sort(([,a],[,b]) => (a.num || 0) - (b.num || 0))
    .map(([k,v]) => `<option value="${k}" ${existingQuest?.chapter === k ? 'selected' : ''}>${(v.short || k).replace(/</g,'&lt;')}</option>`)
    .join('');

  // Wie kan een missie geven: personages en organisaties. De naam is wat je
  // typt; bij het opslaan zoeken we het id erbij.
  let _gevers = [];
  try {
    const [pers, orgs] = await Promise.all([
      api.listEntities('personages').catch(() => []),
      api.listEntities('organisaties').catch(() => []),
    ]);
    _gevers = [
      ...pers.map(e => ({ id: e.id, naam: e.name, type: 'personages' })),
      ...orgs.map(e => ({ id: e.id, naam: e.name, type: 'organisaties' })),
    ];
  } catch { /* leeg */ }
  window._questGevers = _gevers;
  const _geverNaam = _gevers.find(g => g.id === existingQuest?.geverId)?.naam || '';
  const _geverOpties = _gevers.map(g => `<option value="${esc(g.naam)}">`).join('');

  // Laad facties voor de koppeling
  let factieOpties = '<option value="">— geen factie —</option>';
  try {
    const fd = await api.getFacties();
    factieOpties += (fd.facties || []).map(f =>
      `<option value="${f.id}" ${existingQuest?.factieId === f.id ? 'selected' : ''}>${f.naam}</option>`
    ).join('');
  } catch {}

  // Zelfde venster en dezelfde bouwstenen als de rest van de app
  // (`window.app.openModal` + dm-form-row / dm-input / dm-btn). Dit formulier had
  // een eigen overlay met eigen `quest-modal-*`-klassen, en dan krijg je voor
  // hetzelfde soort werk twee verschillende vensters.
  window.app.openModal(existingQuest ? 'Missie bewerken' : 'Nieuwe missie', '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-title">Titel</label>
        <input id="qm-title" class="dm-input" value="${(existingQuest?.title || '').replace(/"/g,'&quot;')}" >
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-desc">Omschrijving</label>
        <textarea id="qm-desc" class="dm-input" rows="4">${esc(existingQuest?.description || '')}</textarea>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-status">Status</label>
        <select id="qm-status" class="dm-input" style="max-width:260px">
          <!-- Zelfde volgorde als de kolommen op het bord, anders zoek je in het
               venster op een andere plek dan waar je hem net zag staan. -->
          <option value="verborgen"     ${(existingQuest?.status ?? defaultStatus) === 'verborgen'     ? 'selected':''}>Verborgen (alleen DM)</option>
          <option value="aangevraagd"   ${(existingQuest?.status ?? defaultStatus) === 'aangevraagd'   ? 'selected':''}>Aangevraagd door een party</option>
          <option value="actief"        ${(existingQuest?.status ?? defaultStatus) === 'actief'        ? 'selected':''}>Beschikbaar voor spelers</option>
          <option value="in-uitvoering" ${(existingQuest?.status ?? defaultStatus) === 'in-uitvoering' ? 'selected':''}>In uitvoering</option>
          <option value="voltooid"      ${(existingQuest?.status ?? defaultStatus) === 'voltooid'      ? 'selected':''}>Voltooid</option>
          <option value="mislukt"       ${(existingQuest?.status ?? defaultStatus) === 'mislukt'       ? 'selected':''}>Mislukt</option>
        </select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-gever">Gegeven door</label>
        <input id="qm-gever" class="dm-input" list="qm-gever-dl" autocomplete="off" style="max-width:300px"
          value="${esc(_geverNaam)}">
        <datalist id="qm-gever-dl">${_geverOpties}</datalist>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-chapter">Akte</label>
        <select id="qm-chapter" class="dm-input" style="max-width:260px">
          <option value="">— geen akte —</option>
          ${chOptions}
        </select>
      </div>

      <div class="dm-section-label" style="margin-top:10px">Factie</div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="qm-factie">Hoort bij</label>
        <select id="qm-factie" class="dm-input" style="max-width:260px">${factieOpties}</select>
      </div>
      <div id="qm-factie-velden" style="${existingQuest?.factieId ? '' : 'display:none'}">
        <div class="dm-form-row">
          <label class="dm-form-label" for="qm-vereist-renown">Vereiste Renown</label>
          <input id="qm-vereist-renown" class="dm-input dm-input-sm" type="number" min="0" style="width:80px"
            value="${existingQuest?.vereistRenown ?? 0}">
        </div>
        <div class="dm-form-row">
          <label class="dm-form-label" for="qm-renown-beloning">Renown als beloning</label>
          <input id="qm-renown-beloning" class="dm-input dm-input-sm" type="number" min="0" style="width:80px"
            value="${existingQuest?.renownBeloning ?? 1}">
        </div>
        <div class="dm-form-row">
          <label class="dm-form-label">Geld als beloning</label>
          <div class="dm-knoprij">
            <input id="qm-valuta-fl" class="dm-input dm-input-sm" type="number" min="0" style="width:92px" title="${esc(window._muntNamen().fl)}" placeholder="${esc(window._muntNamen().fl)}"
              value="${existingQuest?.valuta?.fl ?? ''}">
            <input id="qm-valuta-kn" class="dm-input dm-input-sm" type="number" min="0" style="width:92px" title="${esc(window._muntNamen().kn)}" placeholder="${esc(window._muntNamen().kn)}"
              value="${existingQuest?.valuta?.kn ?? ''}">
            <input id="qm-valuta-cl" class="dm-input dm-input-sm" type="number" min="0" style="width:92px" title="${esc(window._muntNamen().cl)}" placeholder="${esc(window._muntNamen().cl)}"
              value="${existingQuest?.valuta?.cl ?? ''}">
          </div>
        </div>
      </div>

      <div class="dm-feature-row" style="margin-top:8px">
        <button class="dm-btn dm-btn-primary" onclick="window._questSave('${existingQuest?.id || ''}')">${icon('save')} Opslaan</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
        ${existingQuest?.id ? `<button class="dm-btn dm-btn-danger" style="margin-left:auto" onclick="window._questDelete('${escArg(existingQuest.id)}')">${icon('trash')} Verwijderen</button>` : ''}
      </div>
    </div>`);
  document.getElementById('qm-title')?.focus();

  // Toon/verberg factie-velden bij wijziging factie-select
  document.getElementById('qm-factie')?.addEventListener('change', (e) => {
    document.getElementById('qm-factie-velden').style.display = e.target.value ? '' : 'none';
  });

  window._questSave = async (id) => {
    const title         = document.getElementById('qm-title')?.value.trim();
    const desc          = document.getElementById('qm-desc')?.value.trim();
    const status        = document.getElementById('qm-status')?.value || 'actief';
    const chapter       = document.getElementById('qm-chapter')?.value || '';
    const factieId      = document.getElementById('qm-factie')?.value || null;
    const vereistRenown = parseInt(document.getElementById('qm-vereist-renown')?.value) || 0;
    const renownBeloning = parseInt(document.getElementById('qm-renown-beloning')?.value) || 0;
    const fl = parseInt(document.getElementById('qm-valuta-fl')?.value) || 0;
    const kn = parseInt(document.getElementById('qm-valuta-kn')?.value) || 0;
    const cl = parseInt(document.getElementById('qm-valuta-cl')?.value) || 0;
    const valuta = (fl || kn || cl) ? { fl, kn, cl } : null;
    if (!title) { alert('Vul een titel in.'); return; }
    const geverNaam = (document.getElementById('qm-gever')?.value || '').trim().toLowerCase();
    const gever = (window._questGevers || []).find(g => g.naam.toLowerCase() === geverNaam);
    const payload = { title, description: desc, status, chapter,
      factieId: factieId || null, vereistRenown, renownBeloning, valuta,
      geverId: gever?.id || null, geverType: gever?.type || 'personages' };
    try {
      if (id) await api.updateQuest(id, payload);
      else    await api.createQuest(payload);
      window.app.closeModal();
      await renderLogboek();
    } catch (err) { alert('Opslaan mislukt: ' + err.message); }
  };
}

// Zoeken deed hier een kale `includes` op kleine letters: 'Ursun' vond niets
// terwijl 'Ursûn' er acht opleverde, en twee woorden achter elkaar ('rogarr
// eendragt') nooit iets. De kaartjes-tabs, de spreuken en het bestiarium
// gebruiken al `window._normSearch`/`_searchTokens` — diakriet weg, en elk
// woord moet érgens matchen. Het logboek was de laatste die achterbleef.
const _logNorm   = (v) => window._normSearch?.(v) ?? String(v ?? '').toLowerCase();
const _logTokens = (q) => window._searchTokens?.(q) ?? _logNorm(q).split(/\s+/).filter(Boolean);

function _logboekHooiberg(e, hk) {
  const ch = hk?.[e.hoofdstuk];
  return _logNorm([
    e.korteSamenvatting, e.samenvatting, e.citaat, e.datum,
    ch?.title, ch?.short,                       // je zoekt ook op de naam van de akte
    ...(e.nieuwPersonages || []), ...(e.terugkerendPersonages || []),
    ...(e.nieuwLocaties || []), ...(e.terugkerendLocaties || []),
    ...(e.organisaties || []), ...(e.voorwerpen || []), ...(e.docs || []),
  ].filter(Boolean).join(' \u00b7 '));
}

function _logboekMatchesSearch(e, q, hk) {
  const tokens = _logTokens(q);
  if (!tokens.length) return true;
  const hooi = _logboekHooiberg(e, hk);
  return tokens.every(t => hooi.includes(t));
}

// De vier plekken die de body opnieuw bouwden hadden alle vier hun eigen kopie
// van dezelfde drie regels; de laatste vergat de zoekterm mee te nemen, zodat
// het zichtbaar maken van een verslag je zoekresultaat stilletjes wegveegde.
function _logboekHerteken(ookInhoud = false) {
  const blad = document.getElementById('av-blad'), inhoud = document.getElementById('av-inhoud');
  if (!blad || !inhoud || !_logboekCache) return;
  const rijen = _logboekRijen(), q = logboekSearch.trim();
  if (!rijen.some(r => r.key === _logboekOpen) && !['genade', ...(isDM() ? ['ontdekt'] : [])].includes(_logboekOpen)) _logboekOpen = rijen[0]?.key ?? null;
  if (ookInhoud) inhoud.innerHTML = _logboekInhoudHtml(rijen);
  // Nooit de balk zelf bij het typen: dan ben je je cursor kwijt.
  inhoud.classList.toggle('is-zoekend', !!q);
  blad.innerHTML = q ? _logboekTreffers(q) : _logboekBlad(rijen);
  if (!q) _logboekNotities(blad);
}

// Een akte heeft een verborgen sessielog-entry waar de beelden in leven — de
// akte-importer en de uploadknop in het schrijfscherm schrijven daarin. Dat is
// een bergplaats, geen verslag, maar hij stond wel als kaartje in de tijdlijn:
// een leeg kaartje met een boekicoon en 'Geïmporteerde scène-afbeeldingen'
// erboven. Eén ervan stond in deze campagne zelfs op zichtbaar, dus de spelers
// keken ernaar. Zijn beelden horen wél in de strip bovenaan de akte — die leest
// `chEntries` ongefilterd, dus daar verandert niets.
// De eis 'en verder helemaal leeg' staat er zodat een echt verslag dat toevallig
// zo heet niet verdwijnt.
const _isBeelddrager = (e) =>
  /sc[eè]ne-afbeeldingen/i.test(e.korteSamenvatting || '')
  && !(e.samenvatting || '').trim()
  && !(e.citaat || '').trim();

// ── Wie en wat je tegenkwam ────────────────────────────────────────────────
// Het regie-script van een akte draagt al precies wat er langskwam: kaartjes,
// beelden, encounters, dungeons. Het logboek liet daarvan alleen de beelden en
// de documenten zien. Hier staan de kaartjes — ontdubbeld, in de volgorde
// waarin je ze tegenkwam, en alleen wat deze kijker kent.
const _KAART_SOORT = {
  personages:   { label: 'Personages',   ic: 'user' },
  locaties:     { label: 'Locaties',     ic: 'castle' },
  organisaties: { label: 'Organisaties', ic: 'landmark' },
  voorwerpen:   { label: 'Voorwerpen',   ic: 'package' },
  // Documenten stonden hieronder als eigen band met miniaturen. Het zijn
  // gewoon kaartjes, dus ze horen in deze lijst — en dan is het één blok in
  // plaats van twee die hetzelfde doen.
  documenten:   { label: 'Documenten',   ic: 'scroll-text' },
};

// `al`: wat in de verslagen hierboven al genoemd is; dat noemen we geen tweede keer.
function _akteKaartjesHtml(info, docs = [], al = new Set()) {
  const gezien = [];
  for (const st of (info?.script || [])) {
    if (st?.type !== 'entity' || !st.entityId) continue;
    const soort = st.entityType;
    if (!_KAART_SOORT[soort]) continue;
    const sleutel = `${soort}:${st.entityId}`;
    if (al.has(sleutel)) continue;
    const kaart = (_akteKaartjes[soort] || []).find(e => e.id === st.entityId);
    if (!kaart) continue;                               // niet onthuld voor deze kijker
    al.add(sleutel);
    gezien.push({ soort, kaart });
  }
  // De documenten die de DM aan de akte hing komen hier ook binnen; die staan
  // niet altijd in het script.
  for (const d of docs) {
    const sleutel = `documenten:${d.id}`;
    if (al.has(sleutel)) continue;
    al.add(sleutel);
    gezien.push({ soort: 'documenten', kaart: d });
  }
  if (!gezien.length) return '';

  // Per soort gegroepeerd, in de volgorde van _KAART_SOORT: anders staat een
  // los voorwerp tussen twee personages en leest de rij als een opsomming
  // zonder kop of staart.
  // Per soort een uitklap. Elf personages en negen locaties naast elkaar is een
  // muur van namen; dichtgeklapt zie je in één regel wát er is en hoeveel.
  let html = '';
  for (const [soort, meta] of Object.entries(_KAART_SOORT)) {
    const rij = gezien.filter(g => g.soort === soort);
    if (!rij.length) continue;
    html += `<details class="akte-kaartjes-rij">
      <summary class="akte-kaartjes-lbl">${icon(meta.ic)} <span>${meta.label}</span>
        <span class="akte-kaartjes-n">${rij.length}</span></summary>
      <div class="akte-kaartjes-chips">
        ${rij.map(({ kaart }) => {
          const dim = isDM() && kaart._visibility && kaart._visibility !== 'visible';
          return `<button class="akte-kaartje${dim ? ' akte-kaartje--dim' : ''}"
            onclick="window._openDetail('${escArg(soort)}','${escArg(kaart.id)}')"
            title="${esc(kaart.name || '')}">${esc(kaart.name || '')}</button>`;
        }).join('')}
      </div>
    </details>`;
  }
  return `<div class="akte-kaartjes">
    <div class="logboek-docs-label">${icon('folder-open')} Ook langsgekomen</div>
    ${html}
  </div>`;
}

// ── Dungeons van deze akte ─────────────────────────────────────────────────
// Bewust géén "2 van de 7 kamers": dat verklapt hoe groot de dungeon is, en dat
// is precies wat de mist verbergt. Alleen de stand: nog in het donker
// (`partyAccess`) of uitgespeeld (`partyCompleted`).
function _akteDungeonsHtml(ch) {
  const gid = window._activeGroupId || null;
  const mijne = (_akteDungeons || []).filter(d => d.hoofdstukId === ch);
  if (!mijne.length) return '';
  const kaartjes = mijne.map(d => {
    const uit = gid ? (d.partyCompleted || []).includes(gid) : (d.partyCompleted || []).length > 0;
    return `<button class="akte-dungeon${uit ? ' akte-dungeon--uit' : ''}"
      onclick="window._openKaartFullscreen('dungeon','${escArg(d.id)}')">
      ${icon(uit ? 'check' : 'compass')}
      <span class="akte-dungeon-naam">${esc(d.name || 'Dungeon')}</span>
      <span class="akte-dungeon-stand">${uit ? 'Uitgespeeld' : 'Verkend'}</span>
    </button>`;
  }).join('');
  return `<div class="akte-dungeons">
    <div class="logboek-docs-label">${icon('door-open')} Dungeons</div>
    <div class="akte-dungeon-rij">${kaartjes}</div>
  </div>`;
}

function _logboekTreffers(q) {
  const { allEntries, hk } = _logboekCache, woorden = _logTokens(q);
  const raak = allEntries.filter(e => _logEchte(e) && _logboekMatchesSearch(e, q, hk)).sort((a, b) => (hk[b.hoofdstuk]?.num ?? -1) - (hk[a.hoofdstuk]?.num ?? -1) || String(b.datum || '').localeCompare(String(a.datum || '')));
  if (!raak.length) return `<p class="av-leeg">Niets gevonden over ${esc(q)}.</p>`;
  return `<p class="av-tel" role="status">${raak.length === 1 ? 'Eén verslag' : `${raak.length} verslagen`}</p>` + raak.map(e => {
    const a = hk[e.hoofdstuk];
    return av.trefferHtml({ id: e.id, akte: { key: e.hoofdstuk || '_', naam: a ? `Akte ${a.num} · ${a.title}` : 'Losse verslagen' }, titel: e.gevecht?.naam || e.korteSamenvatting || 'Zonder titel', op: av.datum(e.datum),
      stuk: av.knipsel([e.samenvatting, e.citaat, ...(e.gevecht?.tegenstanders || []).map(t => t.naam)].filter(Boolean).join(' '), woorden, _logNorm) });
  }).join('');
}

const _WIE = [['nieuwPersonages', 'personages', true], ['terugkerendPersonages', 'personages'], ['nieuwLocaties', 'locaties', true], ['terugkerendLocaties', 'locaties'],
  ['organisaties', 'organisaties'], ['voorwerpen', 'voorwerpen'], ['docs', 'documenten'], ['nieuw', 'personages', true], ['terugkerend', 'personages']];
/** Wie en wat er in dit verslag voorkwam. Kent deze kijker het kaartje, dan is het een knop. */
function _wieVan(e) {
  const al = new Set();
  return _WIE.flatMap(([veld, soort, nieuw]) => (e[veld] || []).map(naam => {
    if (al.has(naam)) return null; al.add(naam);
    const k = (_akteKaartjes[soort] || []).find(x => x.name === naam);
    return { naam, nieuw, soort, icoon: _KAART_SOORT[soort].ic, id: k?.id || '', src: k ? api.thumbUrl(k.id) : '' };
  })).filter(Boolean);
}

const _notitie = {};   // speler en sessieId → wat je er zelf bij schreef
const _notSleutel = (id) => `${window.app?.state?.playerName}|${id}`;
function _logboekBlad(rijen) {
  if (_logboekOpen === 'genade') return `<h2 class="av-titel">${icon('swords')} Genadeslagen</h2>${_genadeslagenHtml(_genadeslagen(_logboekCache.allEntries, _logboekCache.hk))}`;
  if (_logboekOpen === 'ontdekt') {
    _ontdekBlokHtml().then(html => { const v = document.getElementById('av-ontdekt'); if (v) v.innerHTML = html || '<p class="av-leeg">Nog niets ontdekt.</p>'; });
    return `<h2 class="av-titel">${icon('compass')} Ontdekt</h2><div id="av-ontdekt"></div>`;
  }
  const i = rijen.findIndex(r => r.key === _logboekOpen), r = rijen[i], dm = isDM();
  if (!r) return `<div class="av-leeg">${icon('book-open')}<p>${dm ? 'Er staat nog niets in het logboek. Een verslag schrijf je in de Meesterkamer, bij Aktes.' : 'Er staat nog niets in. Na jullie eerste avond lees je hier hoe het ging.'}</p></div>`;
  const { allEntries, hk } = _logboekCache, a = hk[r.key] || {};
  const alles = allEntries.filter(e => (e.hoofdstuk || '_') === r.key).sort((x, y) => String(x.datum || '').localeCompare(String(y.datum || '')));
  const banner = a.bannerImg || _normImages(alles.flatMap(e => e.images || []))[0]?.id;
  // De bergplaats van de regie is geen verslag, maar wat daaruit onthuld is hoort wel bij de akte.
  const los = alles.filter(_isBeelddrager).filter(e => _fotosVan(e).length);
  const docs = (a.documenten || []).map(id => _documenten.find(d => d.id === id)).filter(Boolean).sort((x, y) => _sortKey(x.name).localeCompare(_sortKey(y.name), 'nl', { sensitivity: 'base' }));
  const speler = !dm && !!window.app?.state?.playerName;
  const fotos = (e) => _fotosVan(e).map(f => ({ id: f.id, bij: f.caption || '', dicht: dm && f.visible === false, src: api.thumbUrlBreed(f.id) }));
  return av.akteKop({ key: r.key, num: r.num, titel: r.titel, dag: r.dag, banner: banner && api.thumbUrlBreed(banner), focus: a.bannerFocus, kort: a.spelersSamenvatting ? mdToHtml(a.spelersSamenvatting) : '', dm: dm && !!hk[r.key] })
    + (r.dicht ? `<p class="av-slot">${icon('lock')} Deze akte is verborgen voor deze party.</p>` : '')
    + alles.filter(_logEchte).map(e => e.soort === 'gevecht' ? _renderGevechtEntry(e) : av.verslagHtml({
      id: e.id, titel: e.korteSamenvatting || 'Zonder titel', op: av.datum(e.datum), citaat: e.citaat ? mdToHtml(e.citaat) : '', tekst: e.samenvatting ? mdToHtml(e.samenvatting) : '',
      fotos: fotos(e), wie: _wieVan(e), dm, dicht: dm && !e.visible, notitie: speler ? _notitie[_notSleutel(e.id)] ?? '' : null })).join('')
    + los.map(e => av.verslagHtml({ id: e.id, titel: 'Wat jullie zagen', op: '', citaat: '', tekst: '', fotos: fotos(e), wie: [], dm: false, dicht: false, notitie: null })).join('')
    + _akteKaartjesHtml(a, docs, new Set(alles.flatMap(e => _wieVan(e)).filter(w => w.id).map(w => `${w.soort}:${w.id}`))) + _akteDungeonsHtml(r.key) + av.bladerHtml(rijen[i + 1], rijen[i - 1]);
}

// Je eigen aantekening bij een verslag: groeit mee met wat je typt en bewaart zichzelf.
function _logboekNotities(blad) {
  const hoog = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
  for (const t of blad.querySelectorAll('[data-notitie]')) {
    const id = t.dataset.notitie, stand = t.closest('.av-notitie').querySelector('[data-stand]');
    let timer = null, laatst = t.value;
    const bewaar = async () => {
      clearTimeout(timer);
      if (t.value === laatst) return;
      const nu = laatst = t.value; stand.textContent = 'opslaan…';
      try { await api.savePlayerNote(id, nu); if (laatst === nu) stand.textContent = 'bewaard'; }
      catch { laatst = null; stand.textContent = 'niet bewaard, typ door om het opnieuw te proberen'; }
    };
    t.addEventListener('input', () => { _notitie[_notSleutel(id)] = t.value; hoog(t); clearTimeout(timer); timer = setTimeout(bewaar, 900); });
    t.addEventListener('blur', bewaar);
    hoog(t);
    if (_notitie[_notSleutel(id)] === undefined) api.getPlayerNotes(id).then(d => {
      const v = d?.note || ''; if (_notitie[_notSleutel(id)] !== undefined) return;
      _notitie[_notSleutel(id)] = laatst = v; if (t.isConnected) { t.value = v; hoog(t); }
    }).catch(() => { stand.textContent = 'je aantekening kon niet worden opgehaald'; t.disabled = true; });
  }
}

// Normalize images: supports legacy string[], {id,caption}[], and new {id,caption,visible}[]
function _normImages(images) {
  return images.map(img =>
    typeof img === 'string'
      ? { id: img, caption: '', visible: true }
      : { visible: true, ...img }   // default visible:true for entries without the field
  );
}

// Save image visibility to server and update local archiefData
window._toggleImageVisible = async (sessieId, imgId, newVisible) => {
  const entry = (archiefData.sessieLog || []).find(s => s.id === sessieId);
  if (!entry) return;
  entry.images = (entry.images || []).map(img => {
    const id = typeof img === 'string' ? img : img.id;
    return id === imgId
      ? { ...(typeof img === 'string' ? { id } : img), visible: newVisible }
      : img;
  });
  await api.updateSessieLog(sessieId, { images: entry.images });
};

// ── Het verslag van een gevecht ─────────────────────────────────────────────
// Een gevecht is geen sessieverslag: er valt niets te lezen, er valt iets af
// te lezen. Wie stond er tegenover je, hoe liep het af, hoeveel ronden duurde
// het, en wie ging er neer. Daarom een eigen kaart met die vier dingen, in de
// kleur van de afloop — en voor de DM het ronde-voor-ronde-log eronder,
// dichtgeklapt, want dat is boekhouding.
const _UITKOMST = {
  overwinning: { label: 'Overwinning', ic: 'star',  cls: 'gv-kaart--winst' },
  nederlaag:   { label: 'Nederlaag',   ic: 'skull', cls: 'gv-kaart--verlies' },
  onbeslist:   { label: 'Onbeslist',   ic: 'swords', cls: '' },
};

function _renderGevechtEntry(e) {
  const g = e.gevecht || {};
  const u = _UITKOMST[g.uitkomst] || _UITKOMST.onbeslist;
  const tegen = (g.tegenstanders || [])
    .map(t => `<span class="gv-tegen">${esc(t.naam)}${t.aantal > 1 ? `<span class="gv-tegen-n">×${t.aantal}</span>` : ''}</span>`)
    .join('');
  const log = isDM() ? (e.logDm || []) : [];
  return `
    <div class="gv-kaart ${u.cls}${isDM() && !e.visible ? ' is-dicht' : ''}" id="av-v-${esc(e.id)}">
      <div class="gv-kop">
        <span class="gv-zegel" title="${u.label}">${icon(u.ic)}</span>
        <div class="gv-kop-tekst">
          <div class="gv-uitkomst">${u.label}</div>
          <h3 class="gv-naam">${esc(g.naam || e.korteSamenvatting || 'Gevecht')}</h3>
        </div>
        <!-- Datum en slotje staan in de kopregel zelf; het slotje hing er
             absoluut overheen en dekte de datum af. -->
        ${e.datum ? `<span class="gv-datum">${esc(av.datum(e.datum))}</span>` : ''}
        ${isDM() && !e.visible
          ? `<span class="logboek-verborgen-badge dm-only" title="Geen eenduidige party — alleen jij ziet dit verslag">${icon('lock')}</span>`
          : ''}
      </div>
      ${tegen ? `<div class="gv-rij"><span class="gv-rij-lbl">Tegenover je</span><div class="gv-tegens">${tegen}</div></div>` : ''}
      <div class="gv-rij gv-rij--feiten">
        <span class="gv-feit">${icon('hourglass')} ${g.ronden || 1} ronde${(g.ronden || 1) === 1 ? '' : 'n'}${g.duurMin ? ` · ${g.duurMin} min` : ''}</span>
        ${(g.gevallen || []).length
          ? `<span class="gv-feit gv-feit--val">${icon('skull')} ${(g.gevallen || []).map(esc).join(', ')} ging${(g.gevallen || []).length > 1 ? 'en' : ''} neer</span>`
          : `<span class="gv-feit">${icon('check')} Niemand ging neer</span>`}
      </div>
      ${(g.momenten || []).map(m => `<blockquote class="gv-quote">&ldquo;${esc(m.tekst)}&rdquo;
        <cite>${esc(m.speler)}, over ${esc(m.doel)}</cite></blockquote>`).join('')}
      ${(g.doodsstrijd || []).filter(d => ['op', 'stabiel', 'dood'].includes(d.uitkomst)).length ? `<div class="gv-rij gv-rij--feiten">
        ${(g.doodsstrijd || []).map(d => d.uitkomst === 'op'
            ? `<span class="gv-feit">${icon('heart-pulse')} ${esc(d.naam)} stond op${d.nat20 ? ' met een Natural 20' : ''}</span>`
          : d.uitkomst === 'stabiel' ? `<span class="gv-feit">${icon('heart')} ${esc(d.naam)} werd stabiel</span>`
          : d.uitkomst === 'dood' ? `<span class="gv-feit gv-feit--val">${icon('skull')} ${esc(d.naam)} is gevallen</span>` : '').join('')}
      </div>` : ''}
      ${(g.daden || []).length ? `<div class="gv-daden">${g.daden.map(d => `<div class="gv-daad"><img src="${esc(api.thumbUrl(d.id))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <p><b>${esc(d.naam)}</b>${d.keer.map(k => `<span class="gv-keer gv-keer--${esc(k.soort)}">${esc(k.naam)}${k.n > 1 ? ` <i>×${k.n}</i>` : ''}</span>`).join('')}</p></div>`).join('')}</div>` : ''}
      ${log.length ? `<details class="gv-log dm-only">
        <summary>${icon('scroll-text')} Ronde voor ronde (${log.length})</summary>
        <div class="gv-log-body">${log.map(r => `<div class="gv-log-regel"><span class="gv-log-ronde">R${r.ronde ?? '?'}</span>${esc(r.tekst)}</div>`).join('')}</div>
      </details>` : ''}
    </div>`;
}

export function openLogboekEditor(editId, voorAkte) {
  window._openSessieEditor(editId, voorAkte);
}

window._toggleSessieVis = async (id, currentVisible) => {
  await api.updateSessieLog(id, { visible: !currentVisible });
  // Werk alleen archiefData bij en herbouw de body — geen tabContent.innerHTML reset
  // (de scroll-positie blijft behouden; socket logboek:updated doet daarna een volledige refresh)
  const entry = (archiefData.sessieLog || []).find(e => e.id === id);
  if (entry) {
    entry.visible = !currentVisible;
    entry._chapterHidden = entry._chapterHidden; // ongewijzigd
  }
  // DM ziet altijd alles; _logboekCache blijft staan (de socket doet straks een echte refresh)
  _logboekHerteken();
};

let logEditorTags = {
  nieuwPersonages: [], terugkerendPersonages: [],
  nieuwLocaties:   [], terugkerendLocaties:   [],
  organisaties: [], voorwerpen: [], docs: [],
};
let logAllPersonageNames  = [];
let logAllLocatieNames    = [];
let logAllOrganisatieNames = [];
let logAllVoorwerpNames   = [];
let logAllDocNames        = [];
// Image editor state: { id, url, isNew, file? }
let logEditorImages        = [];
let logEditorImagesToDelete = [];

window._addLogImages = (files) => {
  for (const file of files) {
    const id = 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    logEditorImages.push({ id, url: URL.createObjectURL(file), isNew: true, file, caption: '', visible: false });
  }
  _refreshLogImages();
};
window._removeLogImage = (idx) => {
  const img = logEditorImages[idx];
  if (!img.isNew) logEditorImagesToDelete.push(img.id);
  else URL.revokeObjectURL(img.url);
  logEditorImages.splice(idx, 1);
  _refreshLogImages();
};
window._toggleLogImageVisible = (idx) => {
  if (logEditorImages[idx]) {
    logEditorImages[idx].visible = !logEditorImages[idx].visible;
    _refreshLogImages();
  }
};

function _refreshLogImages() {
  const c = document.getElementById('log-img-preview');
  if (!c) return;
  c.innerHTML = logEditorImages.length
    ? logEditorImages.map((img, i) => `
        <div class="flex flex-col gap-1 flex-shrink-0" style="width:5rem">
          <div class="relative w-20 h-20 rounded overflow-hidden border border-room-border bg-room-elevated">
            <img src="${img.url}" class="w-full h-full object-cover${img.visible ? '' : ' opacity-40'}">
            <button type="button" onclick="window._removeLogImage(${i})"
              class="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 hover:bg-black/80 text-white rounded-full text-xs flex items-center justify-center transition">\u00d7</button>
            <button type="button" onclick="window._toggleLogImageVisible(${i})"
              title="${img.visible ? 'Zichtbaar — klik om te verbergen' : 'Verborgen — klik om te onthullen'}"
              class="absolute bottom-0.5 right-0.5 w-5 h-5 ${img.visible ? 'bg-gold-dim text-room-bg' : 'bg-black/70 text-ink-dim'} rounded-full text-xs flex items-center justify-center transition">
              ${img.visible ? icon('eye') : icon('lock')}</button>
          </div>
          <input type="text" placeholder="Onderschrift…" value="${esc(img.caption || '')}"
            oninput="window._updateLogImageCaption(${i}, this.value)"
            class="w-full px-1 py-0.5 text-[10px] bg-room-bg border border-room-border rounded text-ink-bright focus:border-gold-dim focus:outline-none">
        </div>`).join('')
    : '<span class="text-xs text-ink-faint italic">Nog geen afbeeldingen</span>';
}
window._updateLogImageCaption = (idx, val) => {
  if (logEditorImages[idx]) logEditorImages[idx].caption = val;
};

// Toggle akte-zichtbaarheid voor de actieve groep (DM-only)
window._toggleChapterVisibility = async (ch, currentlyHidden) => {
  const groepId = window._activeGroupId;
  if (!groepId) return;
  const newVisible = currentlyHidden; // was hidden → zichtbaar, was zichtbaar → verborgen
  try {
    await api.setChapterVisibility(groepId, ch, newVisible);
    await renderLogboek();
    _akteBeheerChanged();
  } catch (err) { console.error('Chapter visibility toggle failed:', err); }
};

// Activeer regie-balk voor een akte vanuit het logboek (reveal strip niet meer nodig)
window._speelAkte = async (ch, num, title) => {
  if (!window.dmPanel) return;
  try { await api.resetChapterImages(ch); } catch (e) { console.warn('reset images failed', e); }
  window.dmPanel.closeRevealStrip?.();   // sluit de oude reveal strip als die open staat
  window.app?.setActiveAkte?.(ch, num, title);
  // Onthoud serverzijde, per groep (o.a. voor Ursula en om te kunnen hervatten).
  await api.setActiveAkte(ch, num, title, window._activeGroupId || null).catch(() => {});
  const akteTitle = `Akte ${num} · ${title}`;
  window.dmPanel.regieBalkLoad(ch, akteTitle);
  _akteBeheerChanged();
};

// ── Regie-script helpers ──

// Sleep-handvat (6-punts grip) — icons.svg heeft geen grip, dus inline.
const GRIP_SVG = `<svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/><circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/></svg>`;

function _renderAkteScript(ch, info, chEntries) {
  return `<div class="logboek-chapter-script dm-only" id="logboek-script-section-${esc(ch)}">
    ${_verhaalSectieHtml(ch, info)}
    ${_renderAkteScriptInner(ch, info, chEntries)}
  </div>`;
}

// ── Verhaaltekst per akte ───────────────────────────────────────────────────
// De lopende tekst van het hoofdstuk. Twee wegen naar binnen: een .md-bestand
// (de browser leest 'm en stuurt de tekst door) of gewoon plakken. De [[ ]]
// erin zijn niet alleen opmaak: daaruit leiden we af wie er in deze akte
// voorkomt, wie nieuw is en wie nog geen kaartje heeft.
const _verhaalOpen = new Set();     // welke aktes staan in bewerk-stand
const _verhaalNamen = {};           // ch → namenlijst van de server

// Het Verhaal-blok in de Aktes-tab. Dit was de hele tekst, half gerenderd:
// hekjes van diepe koppen, ruwe tabelregels en zesentwintig gebroken
// beeldverwijzingen in een tab die al vol staat. Wat je hier wilt weten is of
// er iets ligt en of er werk aan is — lezen doe je in het schrijfscherm of in
// de lade. Vandaar een samenvatting plus één knop.
function _verhaalSectieHtml(ch, info) {
  const tekst  = info.tekst || '';
  const namen  = _verhaalNamen[ch];
  const zonder = Array.isArray(namen) ? namen.filter(n => !n.kaartje).length : null;
  const leeg   = Array.isArray(namen) ? namen.filter(n => n.concept).length : 0;
  const secties = (tekst.match(/^#{1,6}\s+/gm) || []).length;
  const blokken = (tekst.match(/^>\s*\[!/gm) || []).length;
  const woorden = tekst ? tekst.trim().split(/\s+/).length : 0;
  // Een `![[naam.png]]` uit een vault heeft bij ons nog geen bestand. Dat merk
  // je anders pas aan tafel, als het beeld een leeg kader blijkt.
  const losseBeelden = (tekst.match(/!\[\[([^\]]+)\]\]/g) || [])
    .filter(v => /\.[a-z0-9]{2,4}\]\]$/i.test(v)).length;

  return `
    <div class="logboek-verhaal" id="logboek-verhaal-${esc(ch)}">
      <div class="logboek-script-header">
        <span class="logboek-script-title">${icon('book-open')} Verhaal</span>
        <div class="logboek-script-add-btns">
          <button class="script-add-btn" title="Schrijven — de tekst van deze akte"
            onclick="window._akteSchrijf('${escArg(ch)}')">${icon('feather')}</button>
        </div>
      </div>
      ${tekst ? `
        <div class="verhaal-samenvatting">
          <span>${icon('scroll-text')} ${secties} ${secties === 1 ? 'sectie' : 'secties'}</span>
          <span>${icon('quote')} ${blokken} ${blokken === 1 ? 'regieblok' : 'regieblokken'}</span>
          <span>${icon('book-open')} ${woorden.toLocaleString('nl-NL')} woorden</span>
          ${(zonder || leeg || losseBeelden) ? `
            <button class="verhaal-nakijken" onclick="window._akteNakijken('${escArg(ch)}')"
              title="Wat er nog te doen is voordat je deze akte speelt">
              ${icon('clipboard-list')} ${zonder + leeg + losseBeelden} na te kijken</button>` : ''}
        </div>`
        : `<p class="dm-hint">Nog geen tekst. Schrijf hem met de ganzenveer, of importeer een .md-bestand daarbinnen.</p>`}
    </div>`;
}

// ── Voor je speelt ──────────────────────────────────────────────────────────
// Plaatshouders stapelen zich op: je schrijft een naam, maakt er een leeg
// kaartje bij en gaat door met je zin. Dat is precies goed tijdens het
// schrijven — maar dan moet er wel een plek zijn die zegt wat er nog ligt, en
// die plek is de akte zélf, vlak voordat je hem speelt. Niet een belletje in de
// hoek van het scherm: dit hoort bij het voorbereiden, niet bij het spelen.
window._akteNakijken = async (ch) => {
  const info  = meta?.hoofdstukken?.[ch] || {};
  // De tekst vers ophalen: dit venster gaat ook open vanuit de regie-balk, en
  // dan is de module-`meta` van het archief nog nooit gevuld — je zag dan nul
  // beelden zonder bestand terwijl de balk er zevenentwintig telde.
  let tekst = info.tekst || '';
  if (!tekst) { try { tekst = (await api.akteRegie(ch))?.tekst || ''; } catch { /* dan maar zonder */ } }
  let namen = _verhaalNamen[ch];
  if (namen === undefined) {
    try { namen = (await api.akteNamen(ch)).namen || []; _verhaalNamen[ch] = namen; } catch { namen = []; }
  }
  const zonder  = namen.filter(n => !n.kaartje);
  const leeg    = namen.filter(n => n.concept);
  const beelden = [...new Set((tekst.match(/!\[\[([^\]]+)\]\]/g) || [])
    .map(v => v.slice(3, -2))
    .filter(v => /\.[a-z0-9]{2,4}$/i.test(v)))];

  const rij = (inhoud) => `<div class="pb-entity-item" style="cursor:default">${inhoud}</div>`;
  window.app.openModal(`Na te kijken — ${esc(info.short || info.title || ch)}`, '', `
    ${zonder.length ? `<div class="dm-feature-section" style="margin:0">
      <div class="dm-section-label">${icon('users')} Genoemd, maar geen kaartje (${zonder.length})</div>
      <div class="pb-entity-list">
        ${zonder.map(n => rij(`
          <span class="pb-entity-name">${esc(n.naam)}</span>
          <select class="dm-input dm-input-sm" onchange="window._nakijkMaak('${escArg(ch)}','${escArg(n.naam)}', this.value)">
            <option value="">Kaartje maken…</option>
            <option value="personages">Personage</option>
            <option value="locaties">Locatie</option>
            <option value="organisaties">Organisatie</option>
            <option value="voorwerpen">Voorwerp</option>
            <option value="documenten">Document</option>
          </select>`)).join('')}
      </div></div>` : ''}

    ${leeg.length ? `<div class="dm-feature-section">
      <div class="dm-section-label">${icon('pencil')} Kaartjes die nog leeg zijn (${leeg.length})</div>
      <div class="pb-entity-list">
        ${leeg.map(n => rij(`
          <span class="pb-entity-name">${esc(n.naam)} <span class="dm-hint">· ${esc(n.entityType || '')}</span></span>
          <button class="dm-btn dm-btn-sm dm-btn-primary"
            onclick="window._openEditor('${escArg(n.entityType)}','${escArg(n.entityId)}')">${icon('pencil')} Invullen</button>
          <button class="dm-btn dm-btn-sm dm-btn-ghost" title="Dit kaartje is zo goed — haal het uit de lijst"
            onclick="window._nakijkKlaar('${escArg(ch)}','${escArg(n.entityType)}','${escArg(n.entityId)}', this)">${icon('check')}</button>`)).join('')}
      </div></div>` : ''}

    ${beelden.length ? `<div class="dm-feature-section">
      <div class="dm-section-label">${icon('image')} Beelden zonder bestand (${beelden.length})</div>
      <p class="dm-hint">Koppel ze in het schrijfscherm: elk kader heeft daar een knop <em>Bestand kiezen</em>.</p>
      <div class="pb-entity-list">
        ${beelden.slice(0, 12).map(b => rij(`<span class="pb-entity-name" style="white-space:normal">${esc(b)}</span>`)).join('')}
        ${beelden.length > 12 ? `<p class="dm-hint">…en nog ${beelden.length - 12}.</p>` : ''}
      </div>
      <div class="dm-feature-row">
        <button class="dm-btn dm-btn-primary dm-btn-sm" onclick="window.app.closeModal();window._akteSchrijf('${escArg(ch)}')">
          ${icon('feather')} Naar het schrijfscherm</button>
      </div></div>` : ''}

    ${(!zonder.length && !leeg.length && !beelden.length)
      ? '<p class="dm-hint">Niets meer na te kijken — deze akte is klaar om te spelen.</p>' : ''}`);
};

// Een naam uit de lijst alsnog een kaartje geven (blijft een plaatshouder).
window._nakijkMaak = async (ch, naam, type) => {
  if (!type) return;
  try {
    await api.createEntity(type, { name: naam, data: { concept: 'true' } });
    delete _verhaalNamen[ch];
    await _verhaalLaadNamen(ch);
    window._akteNakijken(ch);
  } catch (e) { alert('Aanmaken mislukt: ' + e.message); }
};

// "Zo is hij goed": de plaatshouder-vlag eraf, zonder de editor te openen. Niet
// elk kaartje hóéft tekst — een naam kan genoeg zijn.
window._nakijkKlaar = async (ch, type, id, btn) => {
  try {
    const ent = await api.getEntity(type, id);
    const data = { ...(ent.data || {}) };
    delete data.concept;
    await api.updateEntity(type, id, { ...ent, data });
    delete _verhaalNamen[ch];
    await _verhaalLaadNamen(ch);
    window._akteNakijken(ch);
  } catch (e) { alert('Bijwerken mislukt: ' + e.message); }
};

window._akteSchrijf = async (ch, stand) => {
  const info = meta?.hoofdstukken?.[ch] || {};
  const { openAkteSchrijven } = await import('./akte-schrijven.js?v=60');
  openAkteSchrijven(ch, info.short || info.title || ch, stand);
};
window._logboekVerversen = () => renderLogboek();

// Het tekstvak-in-de-tab en de losse bestandskiezer zijn weg: schrijven,
// importeren en exporteren zitten allemaal in het schrijfscherm. Drie ingangen
// naar dezelfde tekst is er twee te veel — en de twee die weggaan konden minder.

async function _verhaalLaadNamen(ch) {
  try {
    _verhaalNamen[ch] = (await api.akteNamen(ch)).namen || [];
  } catch { _verhaalNamen[ch] = []; }
  _refreshScriptSection(ch);
}

// Een genoemde naam die nog geen kaartje heeft: meteen aanmaken tijdens het
// voorbereiden, in plaats van het later terug te moeten zoeken.
window._verhaalMaakKaartje = async (ch, naam, type) => {
  if (!type) return;
  try {
    await api.createEntity(type, { name: naam, data: { concept: 'true' } });
    delete _verhaalNamen[ch];
    _verhaalLaadNamen(ch);
  } catch (e) { alert('Aanmaken mislukt: ' + e.message); }
};

function _renderAkteScriptInner(ch, info, chEntries) {
  const script = info.script || [];
  const pickerState = _scriptPickerState[ch] || {};

  // Collect all images from this akte's sessions
  const seenFileIds = new Set();
  const allImages = [];
  for (const entry of chEntries) {
    for (const img of (entry.images || [])) {
      const fileId  = typeof img === 'string' ? img : img.id;
      const caption = typeof img === 'object' && img.caption ? img.caption : '';
      if (!seenFileIds.has(fileId)) {
        seenFileIds.add(fileId);
        allImages.push({ sessieId: entry.id, fileId, caption });
      }
    }
  }

  const addedFileIds    = new Set(script.filter(x => x.type === 'image').map(x => x.fileId));
  const addedEntityIds  = new Set(script.filter(x => x.type === 'entity').map(x => x.entityId));
  const addedEncIds     = new Set(script.filter(x => x.type === 'encounter').map(x => x.encounterId));
  const addedDungeonKeys= new Set(script.filter(x => x.type === 'dungeon').map(x => x.dungeonId + '|' + (x.roomId || '')));

  // Script item list
  const scriptHtml = script.length > 0
    ? script.map((item, idx) => {
        const isFirst = idx === 0, isLast = idx === script.length - 1;
        const itemIcon = item.type === 'image'
          ? icon('image')
          : item.type === 'entity'
            ? icon('eye')
            : item.type === 'dungeon'
              ? icon(item.roomId ? 'map-pin' : 'castle')
              : item.type === 'rust'
                ? icon(item.restType === 'long' ? 'moon' : 'zap')
                : item.type === 'brief'
                  ? icon('mail')
                  : item.type === 'missie'
                    ? icon('scroll-text')
                  : item.type === 'loot'
                    ? icon('coins')
                    : item.type === 'kop'
                      ? icon('minus')
                      : item.type === 'muziek'
                        ? icon('music')
                        : icon('crossed-swords', { cls: 'icon-gi' });
        // Rust-stap: vaste, niet-bewerkbare label ("Lange rust — Herberg").
        const rustLabel = item.type === 'rust'
          ? `${item.restType === 'long' ? 'Lange' : 'Korte'} rust — ${item.locatie === 'herberg' ? 'Herberg' : 'Veld'}`
          : '';
        // Brief-stap: vaste label ("Brief: <titel> — Party/<speler>").
        const briefLabel = item.type === 'brief'
          ? `Brief${item.titel ? `: ${item.titel}` : ''} — ${item.ontvangerType === 'groep' ? 'Party' : (item.spelerNaam || 'Speler')}`
          : '';
        // Image-stappen: inline bewerkbaar onderschrift (spelers zien dit bij een reveal).
        // Andere types tonen hun (niet-bewerkbare) entiteit-/encounter-/rust-naam.
        // Muziek-stap: naam plus of hij blijft herhalen.
        const muziekLabel = item.type === 'muziek'
          ? `${item.name || 'Muziek'}${item.herhaal ? ' — herhalen' : ''}`
          : '';
        const nameHtml = item.type === 'image'
          ? `<input class="script-item-name script-item-name--input" value="${esc(item.caption || '')}" placeholder="Onderschrift…"
               onchange="window._scriptRename('${escArg(ch)}','${escArg(item.id)}',this.value)"
               onkeydown="if(event.key==='Enter'){this.blur();}">`
          : item.type === 'kop'
            ? `<input class="script-item-name script-item-name--input script-item-name--kop" value="${esc(item.titel || '')}" placeholder="Naam van de sectie…"
                 onchange="window._scriptKopHernoem('${escArg(ch)}','${escArg(item.id)}',this.value)"
                 onkeydown="if(event.key==='Enter'){this.blur();}">`
            : `<span class="script-item-name">${esc(item.type === 'rust' ? rustLabel
                : item.type === 'brief' ? briefLabel
                : item.type === 'muziek' ? muziekLabel
                : (item.name || '—'))}</span>`;
        // Thumbnail-box met placeholder-icoon eronder: laadt de afbeelding niet (of
        // ontbreekt fileId, bv. bij een geluid-stap), dan blijft het nette icoon staan
        // i.p.v. het lelijke browser-"broken image"-vraagteken (onerror verwijdert de img).
        const thumb = item.type === 'image'
          ? `<span class="script-item-thumb">${icon('image', { cls: 'script-item-thumb-ph' })}${item.fileId ? `<img src="${api.fileUrl(item.fileId)}" alt="" onerror="this.remove()">` : ''}</span>`
          : '';
        const hasSnd  = !!item.soundFileId;
        const sndOpen = _scriptSoundOpen.has(item.id);
        return `<div class="script-item-wrap"
            ondragover="window._scriptDragOver(event,'${escArg(item.id)}')"
            ondrop="window._scriptDrop(event,'${escArg(ch)}','${escArg(item.id)}')">
          <div class="script-item">
            <span class="script-item-grip" draggable="true" title="Sleep om te herordenen"
              ondragstart="window._scriptDragStart(event,'${escArg(ch)}','${escArg(item.id)}')"
              ondragend="window._scriptDragEnd(event)">${GRIP_SVG}</span>
            ${thumb}
            <span class="script-item-icon">${itemIcon}</span>
            ${nameHtml}
            ${hasSnd ? `<span class="script-item-snd-chip" title="Geluid ingesteld: ${esc(item.soundLabel || 'geluid')}${item.soundLoop ? ' (loop)' : ''}">${icon('music')}${item.soundLoop ? ' ⟳' : ''}</span>` : ''}
            <div class="script-item-actions">
              <button class="script-icon-btn${hasSnd ? ' script-icon-btn--snd-on' : ''}${sndOpen ? ' is-active' : ''}"
                onclick="window._scriptToggleSoundEditor('${escArg(ch)}','${escArg(item.id)}')" title="Geluid bij reveal">${icon('volume-2')}</button>
              <button class="script-icon-btn script-icon-btn--del"
                onclick="window._scriptRemove('${escArg(ch)}','${escArg(item.id)}')" title="Verwijderen">${icon('x')}</button>
            </div>
          </div>
          ${sndOpen ? `<div class="script-snd-editor">${_scriptSoundEditorHtml(ch, item)}</div>` : ''}
        </div>`;
      }).join('')
    : `<p class="dm-hint" style="margin:4px 0 0">Geen script-items. Voeg afbeeldingen, kaartjes, gevechten, dungeons, rust of een brief toe via de knoppen hieronder.</p>`;

  // Picker panel
  let pickerHtml = '';
  if (pickerState.mode === 'image') {
    // Upload-knop bovenaan: afbeeldingen direct in de Meesterkamer toevoegen —
    // geen omweg meer via het Logboek. Ze belanden in een verborgen sessielog-
    // entry van deze akte, dus reveal/banner/logboek-carousel werken meteen.
    const uploadBtn = `
      <label class="dm-btn dm-btn-sm dm-btn-primary" style="cursor:pointer;display:inline-flex;align-items:center;gap:5px;margin-bottom:8px">
        ${icon('image')} Upload afbeelding
        <input type="file" accept="image/*" multiple hidden
          onchange="window._scriptUploadImages('${escArg(ch)}', this.files); this.value=''">
      </label>`;
    const thumbs = allImages.length === 0
      ? `<p class="dm-hint" style="margin:0">Nog geen afbeeldingen in deze akte — upload er hierboven een.</p>`
      : `<div style="display:flex;flex-wrap:wrap;gap:6px">
        ${allImages.map(img => {
          const added = addedFileIds.has(img.fileId);
          return `<div style="position:relative;cursor:${added ? 'default' : 'pointer'};opacity:${added ? '.55' : '1'}"
            ${added ? '' : `onclick="window._scriptAddImage('${escArg(ch)}','${escArg(img.sessieId)}','${escArg(img.fileId)}','${escArg(img.caption)}')"`}>
            <img src="${api.fileUrl(img.fileId)}" style="width:72px;height:54px;object-fit:cover;border-radius:4px;
              border:2px solid ${added ? 'var(--color-gold-dim)' : 'var(--color-room-border)'}">
            ${added ? `<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
              font-size:18px;background:rgba(0,0,0,0.3);border-radius:4px;color:#fff">${icon('check')}</span>` : ''}
          </div>`;
        }).join('')}
      </div>`;
    pickerHtml = `<div>${uploadBtn}${thumbs}</div>`;
  } else if (pickerState.mode === 'entity') {
    const entityList = pickerState.entities;
    const dlOptions = entityList === undefined ? '' :
      entityList.filter(e => !addedEntityIds.has(e.id))
        .map(e => `<option value="${esc(e.name || '')}"></option>`).join('');
    pickerHtml = `
      <input class="dm-input" type="text"
        list="script-entity-dl-${esc(ch)}"
        id="script-entity-search-${esc(ch)}"
        placeholder="${entityList === undefined ? 'Laden…' : 'Zoek en selecteer een kaartje…'}"
        ${entityList === undefined ? 'disabled' : ''}
        style="width:100%;font-size:12px"
        onchange="window._scriptEntityPick('${escArg(ch)}', this.value); this.value=''">
      <datalist id="script-entity-dl-${esc(ch)}">${dlOptions}</datalist>`;
  } else if (pickerState.mode === 'encounter') {
    const encounters = pickerState.encounters;
    const dlEncOptions = encounters === undefined ? '' :
      encounters.filter(e => !addedEncIds.has(e.id))
        .map(e => `<option value="${esc(e.name || '')}"></option>`).join('');
    pickerHtml = `
      <input class="dm-input" type="text"
        list="script-enc-dl-${esc(ch)}"
        id="script-enc-search-${esc(ch)}"
        placeholder="${encounters === undefined ? 'Laden…' : encounters.length === 0 ? 'Geen gevechten — maak er eerst een aan.' : 'Zoek en selecteer een gevecht…'}"
        ${(encounters === undefined || encounters.length === 0) ? 'disabled' : ''}
        style="width:100%;font-size:12px"
        onchange="window._scriptEncounterPick('${escArg(ch)}', this.value); this.value=''">
      <datalist id="script-enc-dl-${esc(ch)}">${dlEncOptions}</datalist>`;
  } else if (pickerState.mode === 'dungeon') {
    const dungeons = pickerState.dungeons;
    if (dungeons === undefined) {
      pickerHtml = `<p class="dm-hint">Laden…</p>`;
    } else if (dungeons.length === 0) {
      pickerHtml = `<p class="dm-hint">Geen dungeon-kaarten voor dit hoofdstuk. Maak er eerst een aan onder Kaarten.</p>`;
    } else {
      pickerHtml = dungeons.map(d => {
        const openAdded = addedDungeonKeys.has(d.id + '|');
        const rooms = d.rooms || [];
        return `<div class="script-dng-block">
          <button class="dm-btn dm-btn-sm${openAdded ? ' dm-btn-ghost' : ''}" ${openAdded ? 'disabled' : ''}
            style="text-align:left;${openAdded ? 'opacity:.5' : ''}"
            onclick="window._scriptAddDungeon('${escArg(ch)}','${escArg(d.id)}','')">
            ${icon('castle')} ${openAdded ? '✓ ' : ''}Open “${esc(d.name || 'Dungeon')}”</button>
          ${rooms.length
            ? `<div class="script-dng-rooms">${rooms.map(r => {
                const added = addedDungeonKeys.has(d.id + '|' + r.id);
                return `<button class="dm-btn dm-btn-sm${added ? ' dm-btn-ghost' : ''}" ${added ? 'disabled' : ''}
                  style="text-align:left;${added ? 'opacity:.5' : ''}"
                  onclick="window._scriptAddDungeon('${escArg(ch)}','${escArg(d.id)}','${escArg(r.id)}')">
                  ${icon('map-pin')} ${added ? '✓ ' : ''}${esc(r.name || 'Kamer')}</button>`;
              }).join('')}</div>`
            : `<p class="dm-hint" style="margin:2px 0 0 6px">Geen kamers ingetekend.</p>`}
        </div>`;
      }).join('');
    }
  } else if (pickerState.mode === 'rust') {
    pickerHtml = `<p class="dm-hint" style="margin:0 0 6px">Voeg een rust-moment toe — tijdens het spelen trigger je 'm vanuit de regie-balk:</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        <button class="dm-btn dm-btn-sm" onclick="window._scriptAddRust('${escArg(ch)}','long','veld')">${icon('moon')} Lange rust — Veld</button>
        <button class="dm-btn dm-btn-sm" onclick="window._scriptAddRust('${escArg(ch)}','long','herberg')">${icon('moon')} Lange rust — Herberg</button>
        <button class="dm-btn dm-btn-sm" onclick="window._scriptAddRust('${escArg(ch)}','short','veld')">${icon('zap')} Korte rust — Veld</button>
        <button class="dm-btn dm-btn-sm" onclick="window._scriptAddRust('${escArg(ch)}','short','herberg')">${icon('zap')} Korte rust — Herberg</button>
      </div>`;
  } else if (pickerState.mode === 'kop') {
    pickerHtml = `<p class="dm-hint" style="margin:0 0 6px">Een sectiekop deelt het script op. Onthult niets — hij zet er alleen een streep met een naam tussen, zodat je tijdens het spelen ziet waar je bent. Komt de tekst uit een .md, dan worden de <strong>##</strong>-koppen hier vanzelf ook secties.</p>
      <div style="display:flex;gap:6px">
        <input class="dm-input" id="script-kop-naam-${esc(ch)}" placeholder="Bijv. Aankomst in de haven"
          style="flex:1;font-size:12px" onkeydown="if(event.key==='Enter')window._scriptAddKop('${escArg(ch)}')">
        <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._scriptAddKop('${escArg(ch)}')">${icon('plus')}</button>
      </div>`;
  } else if (pickerState.mode === 'missie') {
    // Een missie *aanbieden* is een regie-daad: op dit punt in het verhaal komt
    // de klus op tafel. De missie zelf maak je op het prikbord; hier zet je
    // alleen wannéér hij zichtbaar wordt. De lijst toont wat nog verborgen is —
    // een missie die al beschikbaar staat valt niets meer te onthullen.
    const missies = pickerState.missies;
    if (missies === undefined) {
      pickerHtml = `<p class="dm-hint">Laden…</p>`;
      _scriptPickerMissies(ch);
    } else if (!missies.length) {
      pickerHtml = `<p class="dm-hint">Geen verborgen missies. Maak er een op het <strong>prikbord</strong> en laat hem in de kolom <em>Verborgen</em> staan; dan kun je hem hier aanbieden.</p>`;
    } else {
      pickerHtml = `
        <p class="dm-hint" style="margin:0 0 6px">Zet hem op dit punt in het verhaal op <em>Beschikbaar</em>. Hoort hij bij een factie, dan staat hij daarna in haar interieur.</p>
        <div class="script-picker-lijst">
          ${missies.map(m => `
            <button class="dm-btn dm-btn-sm script-picker-rij"
              onclick="window._scriptAddMissie('${escArg(ch)}','${escArg(m.id)}','${escArg(m.title || 'Missie')}')">
              ${icon('scroll-text')} <span>${esc(m.title || 'Naamloze missie')}${m.factieNaam ? ` — ${esc(m.factieNaam)}` : ''}</span>
            </button>`).join('')}
        </div>`;
    }
  } else if (pickerState.mode === 'loot') {
    const vondsten = pickerState.loot;
    if (vondsten === undefined) {
      pickerHtml = `<p class="dm-hint">Laden…</p>`;
    } else if (!vondsten.length) {
      pickerHtml = `<p class="dm-hint">Nog geen vondsten. Maak ze aan in de Meesterkamer onder Loot.</p>`;
    } else {
      pickerHtml = `<p class="dm-hint" style="margin:0 0 6px">Zet een vondst in het script — tijdens het spelen onthul je 'm vanuit de regie-balk:</p>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${vondsten.map(v => {
            const added = (script || []).some(x => x.type === 'loot' && x.lootId === v.id);
            return `<button class="dm-btn dm-btn-sm${added ? ' dm-btn-ghost' : ''}" ${added ? 'disabled' : ''}
              style="text-align:left;${added ? 'opacity:.5' : ''}"
              onclick="window._scriptAddLoot('${escArg(ch)}','${escArg(v.id)}','${escArg(v.naam)}')">
              ${icon('coins')} ${added ? '✓ ' : ''}${esc(v.naam)}${v.dc ? ` — DC ${v.dc}` : ''}</button>`;
          }).join('')}
        </div>`;
    }
  } else if (pickerState.mode === 'muziek') {
    // Zoeken gaat via de server (die heeft het token); de DM typt en kiest.
    pickerHtml = `<p class="dm-hint" style="margin:0 0 6px">Zoek een nummer, album of afspeellijst. Tijdens het spelen start je 'm met de muzieknoot in de regie-balk.</p>
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">
        <input class="dm-input" id="script-muziek-q-${esc(ch)}" placeholder="Zoek in Spotify…"
          style="flex:1;font-size:12px" oninput="window._scriptMuziekZoek('${escArg(ch)}')">
        <label class="script-muziek-herhaal" title="Blijven herhalen tot je iets anders start">
          <input type="checkbox" id="script-muziek-herhaal-${esc(ch)}"> herhalen
        </label>
      </div>
      <div id="script-muziek-uitslag-${esc(ch)}" class="script-muziek-uitslag"></div>`;
  } else if (pickerState.mode === 'brief') {
    pickerHtml = `<p class="dm-hint" style="margin:0 0 6px">Stel een brief op — tijdens het spelen verstuur je 'm vanuit de regie-balk (groot op de tablet + in Berichten):</p>
      <button class="dm-btn dm-btn-sm dm-btn-primary" onclick="window._scriptBriefCompose('${escArg(ch)}')">${icon('mail')} Nieuwe brief opstellen…</button>`;
  }

  return `
    <div class="logboek-script-header">
      <span class="logboek-script-title">${icon('clipboard-list')} Regie-script</span>
      <div class="logboek-script-add-btns">
        <button class="script-add-btn${pickerState.mode === 'image'    ? ' is-active' : ''}"
          title="Afbeelding toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','image')">${icon('image')}</button>
        <button class="script-add-btn${pickerState.mode === 'entity'   ? ' is-active' : ''}"
          title="Kaartje toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','entity')">${icon('eye')}</button>
        <button class="script-add-btn${pickerState.mode === 'encounter'? ' is-active' : ''}"
          title="Gevecht toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','encounter')">${icon('crossed-swords',{cls:'icon-gi'})}</button>
        <button class="script-add-btn${pickerState.mode === 'dungeon'? ' is-active' : ''}"
          title="Dungeon of kamer toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','dungeon')">${icon('castle')}</button>
        <button class="script-add-btn${pickerState.mode === 'rust'? ' is-active' : ''}"
          title="Rust toevoegen (lange/korte)"
          onclick="window._scriptTogglePicker('${escArg(ch)}','rust')">${icon('moon')}</button>
        <button class="script-add-btn${pickerState.mode === 'kop'? ' is-active' : ''}"
          title="Sectiekop toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','kop')">${icon('minus')}</button>
        <button class="script-add-btn${pickerState.mode === 'loot'? ' is-active' : ''}"
          title="Vondst toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','loot')">${icon('coins')}</button>
        <button class="script-add-btn${pickerState.mode === 'missie'? ' is-active' : ''}"
          title="Missie aanbieden"
          onclick="window._scriptTogglePicker('${escArg(ch)}','missie')">${icon('scroll-text')}</button>
        <button class="script-add-btn${pickerState.mode === 'brief'? ' is-active' : ''}"
          title="Brief toevoegen"
          onclick="window._scriptTogglePicker('${escArg(ch)}','brief')">${icon('mail')}</button>
        <button class="script-add-btn${pickerState.mode === 'muziek'? ' is-active' : ''}"
          title="Muziek toevoegen (Spotify)"
          onclick="window._scriptTogglePicker('${escArg(ch)}','muziek')">${icon('music')}</button>
      </div>
    </div>
    <div class="logboek-script-items">${scriptHtml}</div>
    ${pickerState.mode
      ? `<div class="logboek-script-picker">${pickerHtml}</div>`
      : ''}
  `;
}

function _refreshScriptSection(ch) {
  const container = document.getElementById(`logboek-script-section-${ch}`);
  if (!container) return;
  // Eén bron voor wat er in dit blok staat: dezelfde functie die het bij het
  // opbouwen tekent. Deze verversing had een eigen kopie, en daardoor bleef de
  // oude stappenlijst openstaan als je hem dichtklapte.
  container.innerHTML = window._akteScriptHtml(ch);
}

// ── Geluid bij een reveal (per script-item: scène of upload + loop) ──
function _scriptSoundEditorHtml(ch, item) {
  const scenes = _scriptScenesCache;
  const sel = item.soundFileId
    ? (scenes || []).find(s => s.fileId === item.soundFileId)?.id || ''
    : '';
  return `
    <div class="script-snd-row">
      <select class="dm-input dm-input-sm script-snd-select"
        onchange="window._scriptSetSceneSound('${escArg(ch)}','${escArg(item.id)}', this.value)">
        <option value="">— kies een scène —</option>
        ${scenes === undefined
          ? '<option disabled>Laden…</option>'
          : scenes.map(s => `<option value="${esc(s.id)}"${sel === s.id ? ' selected' : ''}>${esc(s.label || 'Scène')}</option>`).join('')}
      </select>
      <label class="script-snd-upload-btn" title="Eigen geluid uploaden">${icon('upload')}
        <input type="file" accept="audio/*" style="display:none"
          onchange="window._scriptUploadSound('${escArg(ch)}','${escArg(item.id)}', this.files[0])"></label>
    </div>
    <div class="script-snd-row2">
      <label class="script-snd-loop">
        <input type="checkbox"${item.soundLoop ? ' checked' : ''}
          onchange="window._scriptToggleSoundLoop('${escArg(ch)}','${escArg(item.id)}')"> Loop
      </label>
      ${item.soundFileId ? `
        <button class="script-icon-btn" title="Voorbeeld afspelen"
          onclick="window._scriptPreviewSound('${escArg(item.soundFileId)}', this)">${icon('play')}</button>
        <span class="script-snd-current" title="${esc(item.soundLabel || '')}">${esc(item.soundLabel || 'Geluid')}</span>
        <button class="script-icon-btn script-icon-btn--del" title="Geluid verwijderen"
          onclick="window._scriptClearSound('${escArg(ch)}','${escArg(item.id)}')">${icon('x')}</button>
      ` : '<span class="dm-hint" style="opacity:.6">Nog geen geluid gekozen.</span>'}
    </div>`;
}

function _scriptItemPatch(ch, itemId, patch) {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  const it = script.find(x => x.id === itemId);
  if (!it) return null;
  Object.assign(it, patch);
  return script;
}

async function _scriptLoadScenes(ch) {
  try { const sd = await api.getSounds(); _scriptScenesCache = sd?.ambiance?.scenes || []; }
  catch { _scriptScenesCache = []; }
  _refreshScriptSection(ch);
}

window._scriptToggleSoundEditor = (ch, itemId) => {
  if (_scriptSoundOpen.has(itemId)) _scriptSoundOpen.delete(itemId);
  else {
    _scriptSoundOpen.add(itemId);
    if (_scriptScenesCache === undefined) _scriptLoadScenes(ch);
  }
  _refreshScriptSection(ch);
};

window._scriptSetSceneSound = async (ch, itemId, sceneId) => {
  const scene = (_scriptScenesCache || []).find(s => s.id === sceneId);
  const patch = sceneId
    ? { soundFileId: scene?.fileId || null, soundLabel: scene?.label || 'Scène' }
    : { soundFileId: null, soundLabel: '' };
  const script = _scriptItemPatch(ch, itemId, patch);
  if (script) await _scriptSave(ch, script);
};

// Upload één of meer afbeeldingen rechtstreeks in de akte-voorbereiding (Meesterkamer).
// De bestanden landen in een verborgen "Scène-afbeeldingen"-sessielog-entry van deze
// akte (zelfde patroon als de akte-importer), zodat ze meteen beschikbaar zijn als
// regie-script-stap én bannerkeuze — en tijdens het spelen via reveal zichtbaar worden
// in het logboek. visible:false → spelers zien ze pas na een reveal.
window._scriptUploadImages = async (ch, fileList) => {
  const files = Array.from(fileList || []).filter(f => f && f.type?.startsWith('image/'));
  if (!files.length) return;
  try {
    // Hergebruik de bestaande voorbereidings-entry van deze akte, of maak er een aan.
    let entry = (archiefData.sessieLog || []).find(e =>
      e.hoofdstuk === ch && /sc[eè]ne-afbeeldingen/i.test(e.korteSamenvatting || ''));
    if (!entry) {
      entry = await api.createSessieLog({ hoofdstuk: ch, korteSamenvatting: 'Scène-afbeeldingen', datum: '' });
    }
    // Elk bestand naar de mediabibliotheek uploaden; verzamel als verborgen images.
    const nieuw = [];
    for (const file of files) {
      const id = 'akte-img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      await api.uploadFile(id, file, file.name);
      nieuw.push({ id, caption: '', visible: false });
    }
    // Bestaande images normaliseren (legacy string[] → object) en de nieuwe toevoegen.
    const bestaand = (entry.images || []).map(img =>
      typeof img === 'string' ? { id: img, caption: '', visible: false } : img);
    await api.updateSessieLog(entry.id, { images: [...bestaand, ...nieuw] });
    // Archief-data verversen en de picker herteken (blijf in image-modus).
    await window._loadAkteData?.();
    _scriptPickerState[ch] = { ...(_scriptPickerState[ch] || {}), mode: 'image' };
    _refreshScriptSection(ch);
  } catch (e) { alert('Upload mislukt: ' + e.message); }
};

window._scriptUploadSound = async (ch, itemId, file) => {
  if (!file) return;
  const id = 'akte-snd-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  try {
    await api.uploadFile(id, file);
    const script = _scriptItemPatch(ch, itemId, { soundFileId: id, soundLabel: file.name.replace(/\.[^.]+$/, '') });
    if (script) await _scriptSave(ch, script);
  } catch (e) { alert('Upload mislukt: ' + e.message); }
};

window._scriptToggleSoundLoop = async (ch, itemId) => {
  const cur = (meta?.hoofdstukken?.[ch]?.script || []).find(x => x.id === itemId);
  const script = _scriptItemPatch(ch, itemId, { soundLoop: !cur?.soundLoop });
  if (script) await _scriptSave(ch, script);
};

window._scriptClearSound = async (ch, itemId) => {
  const script = _scriptItemPatch(ch, itemId, { soundFileId: null, soundLabel: '', soundLoop: false });
  if (script) await _scriptSave(ch, script);
};

// Start/stop-toggle. De knop zet zijn eigen icoon om, ook wanneer het fragment
// vanzelf afloopt (de onStop-callback). Voorheen kon je een geluid alleen
// uitzitten — vervelend bij een lange loop.
window._scriptPreviewSound = (fileId, btn) => {
  const herstel = () => {
    if (!btn) return;
    btn.innerHTML = window.icon('play');
    btn.title     = 'Voorbeeld afspelen';
    btn.classList.remove('is-active');
  };
  const speelt = window.soundManager?.preview?.(fileId, herstel);
  if (!btn) return;
  if (speelt) {
    btn.innerHTML = window.icon('square');
    btn.title     = 'Stoppen';
    btn.classList.add('is-active');
  } else {
    herstel();
  }
};

// ── Akte-beheer hergebruik vanuit de Meesterkamer (tab 'Aktes') ──
// De akte-voorbereiding (regie-script, bewerken, speel, zichtbaarheid) is
// verhuisd naar de Meesterkamer. Deze helpers laten dm-panel.js de bestaande
// (globale) akte-functies hergebruiken zonder het Logboek te hoeven openen.
window._akteScriptHtml = (ch) => {
  const info      = meta?.hoofdstukken?.[ch] || {};
  const chEntries = (archiefData.sessieLog || []).filter(e => e.hoofdstuk === ch);
  // Namen ophalen zodra de akte in beeld komt; _verhaalLaadNamen tekent daarna
  // de sectie opnieuw.
  if (info.tekst && _verhaalNamen[ch] === undefined) _verhaalLaadNamen(ch);
  // Heeft deze akte tekst, dan is de tekst het script: de oude strook stappen
  // is dan een tweede lijst die hetzelfde zegt. Hij verdwijnt niet — er staat
  // onthulgeschiedenis aan vast — maar hij gaat dicht, met één regel die zegt
  // wat er ligt.
  const script = info.script || [];
  if (info.tekst && script.length && !_scriptOpen.has(ch)) {
    return _verhaalSectieHtml(ch, info) + `
      <div class="logboek-script-oud">
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._scriptOudToggle('${escArg(ch)}')">
          ${icon('clipboard-list')} ${script.length} stappen uit de oude import — tonen</button>
      </div>`;
  }
  return _verhaalSectieHtml(ch, info) + _renderAkteScriptInner(ch, info, chEntries);
};

// Welke oude scriptstroken staan opengeklapt (alleen bij aktes mét tekst).
const _scriptOpen = new Set();
window._scriptOudToggle = (ch) => {
  if (_scriptOpen.has(ch)) _scriptOpen.delete(ch); else _scriptOpen.add(ch);
  _refreshScriptSection(ch);
};
// Laad archief-data + meta zodat de akte-functies werken vóór het Logboek bezocht is.
window._loadAkteData = async () => {
  try { archiefData = await api.listArchief(); } catch {}
  meta = window.app?.state?.meta || meta;
  return { meta, archiefData };
};
// Hook die dm-panel zet; aangeroepen na elke akte-wijziging om de Aktes-tab te verversen.
window._onAkteBeheerChange = null;
function _akteBeheerChanged() { if (typeof window._onAkteBeheerChange === 'function') window._onAkteBeheerChange(); }

window._scriptTogglePicker = (ch, mode) => {
  const state = _scriptPickerState[ch] || {};
  state.mode  = state.mode === mode ? null : mode;
  _scriptPickerState[ch] = state;
  _refreshScriptSection(ch);
  // Lazy-load data when picker opens
  if (state.mode === 'entity' && state.entities === undefined) {
    _scriptLoadAllEntities(ch);
  } else if (state.mode === 'encounter' && state.encounters === undefined) {
    _scriptLoadEncounters(ch);
  } else if (state.mode === 'dungeon' && state.dungeons === undefined) {
    _scriptLoadDungeons(ch);
  } else if (state.mode === 'loot' && state.loot === undefined) {
    _scriptLoadLoot(ch);
  }
  // Auto-focus search when opening entity picker
  if (state.mode === 'entity') {
    requestAnimationFrame(() => {
      document.getElementById(`script-entity-search-${ch}`)?.focus();
    });
  }
};

// Called when user picks an encounter from the datalist suggestions
window._scriptEncounterPick = (ch, value) => {
  if (!value) return;
  const encounters = (_scriptPickerState[ch] || {}).encounters || [];
  const enc = encounters.find(e => e.name === value);
  if (enc) window._scriptAddEncounter(ch, enc.id, enc.name);
};

// Called when user picks an entity from the datalist suggestions
window._scriptEntityPick = (ch, value) => {
  if (!value) return;
  const state = _scriptPickerState[ch] || {};
  const entities = state.entities || [];
  // Match against "icon name" composite or plain name
  const e = entities.find(x => ((x._icon || '') + ' ' + (x.name || '')) === value)
         || entities.find(x => x.name === value);
  if (e) window._scriptAddEntity(ch, e._type, e.id, e.name);
};

// ── Helpers for entity picker ──

function _renderEntityResults(ch, entities, addedEntityIds, query) {
  if (entities === undefined) return `<p class="dm-hint">Laden…</p>`;
  const q = (query || '').toLowerCase().trim();
  const filtered = q
    ? entities.filter(e => (e.name || '').toLowerCase().includes(q))
    : entities;
  if (filtered.length === 0) return `<p class="dm-hint">Geen resultaten.</p>`;
  return filtered.slice(0, 30).map(e => {
    const added = addedEntityIds.has(e.id);
    return `<button class="dm-btn dm-btn-sm${added ? ' dm-btn-ghost' : ''}"
      style="text-align:left;padding:3px 8px;${added ? 'opacity:.5' : ''}"
      ${added ? 'disabled' : `onclick="window._scriptAddEntity('${escArg(ch)}','${escArg(e._type)}','${escArg(e.id)}','${escArg(e.name || '')}')"`}>
      ${e._icon || icon('eye')} ${added ? '✓ ' : ''}${esc(e.name)}</button>`;
  }).join('');
}

async function _scriptLoadAllEntities(ch) {
  const ENTITY_TYPES = ['personages', 'locaties', 'organisaties', 'voorwerpen', 'documenten'];
  const ICONS = { personages: icon('user'), locaties: icon('map-pin'), organisaties: icon('landmark'), voorwerpen: icon('package'), documenten: icon('scroll-text') };
  try {
    const entityLists = await Promise.all(ENTITY_TYPES.map(t => api.listEntities(t).catch(() => [])));
    const allEntities = [];
    ENTITY_TYPES.forEach((type, idx) => {
      for (const e of (entityLists[idx] || [])) {
        allEntities.push({ id: e.id, name: e.name, _type: type, _icon: ICONS[type] });
      }
    });
    allEntities.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'nl'));
    const state = _scriptPickerState[ch] || {};
    state.entities = allEntities;
    _scriptPickerState[ch] = state;
    // Update datalist + enable input if picker is already visible, else full refresh
    const dlEl    = document.getElementById(`script-entity-dl-${ch}`);
    const inputEl = document.getElementById(`script-entity-search-${ch}`);
    if (dlEl && inputEl) {
      const addedEntityIds = new Set(
        (meta?.hoofdstukken?.[ch]?.script || [])
          .filter(x => x.type === 'entity').map(x => x.entityId)
      );
      dlEl.innerHTML = allEntities.filter(e => !addedEntityIds.has(e.id))
        .map(e => `<option value="${esc(e.name || '')}"></option>`).join('');
      inputEl.disabled = false;
      inputEl.placeholder = 'Zoek en selecteer een kaartje…';
      inputEl.focus();
    } else {
      _refreshScriptSection(ch);
    }
  } catch (err) { console.warn('entity load failed', err); }
}

async function _scriptLoadEncounters(ch) {
  try {
    const list = await api.listEncounters();
    const state = _scriptPickerState[ch] || {};
    state.encounters = list;
    _scriptPickerState[ch] = state;
    // Update datalist + input in-place als de picker al zichtbaar is
    const dlEl    = document.getElementById(`script-enc-dl-${ch}`);
    const inputEl = document.getElementById(`script-enc-search-${ch}`);
    if (dlEl && inputEl) {
      const addedEncIds = new Set(
        (meta?.hoofdstukken?.[ch]?.script || [])
          .filter(x => x.type === 'encounter').map(x => x.encounterId)
      );
      dlEl.innerHTML = list.filter(e => !addedEncIds.has(e.id))
        .map(e => `<option value="${esc(e.name || '')}"></option>`).join('');
      inputEl.disabled = list.length === 0;
      inputEl.placeholder = list.length === 0
        ? 'Geen gevechten — maak er eerst een aan.'
        : 'Zoek en selecteer een gevecht…';
      inputEl.focus();
    } else {
      _refreshScriptSection(ch);
    }
  } catch (err) { console.warn('encounter load failed', err); }
}

async function _scriptLoadDungeons(ch) {
  try {
    const all = await api.listDungeons();
    const state = _scriptPickerState[ch] || {};
    // Alleen dungeons van dit hoofdstuk (val terug op alle als hoofdstukId leeg is).
    state.dungeons = (all || []).filter(d => !d.hoofdstukId || d.hoofdstukId === ch);
    _scriptPickerState[ch] = state;
    _refreshScriptSection(ch);
  } catch (err) { console.warn('dungeon load failed', err); }
}

window._scriptAddDungeon = async (ch, dungeonId, roomId) => {
  const dungeons = (_scriptPickerState[ch] || {}).dungeons || [];
  const d = dungeons.find(x => x.id === dungeonId);
  if (!d) return;
  let name;
  if (roomId) {
    const r = (d.rooms || []).find(x => x.id === roomId);
    name = (d.name ? d.name + ' — ' : '') + (r?.name || 'Kamer');
  } else {
    name = 'Open: ' + (d.name || 'Dungeon');
  }
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  if (script.some(x => x.type === 'dungeon' && x.dungeonId === dungeonId && (x.roomId || '') === (roomId || ''))) return;
  script.push({ id: _scriptGenId(), type: 'dungeon', dungeonId, roomId: roomId || null, name });
  await _scriptSave(ch, script);
};

// Rust-stap: lange/korte rust + locatie (veld/herberg). Wordt tijdens het spelen
// vanuit de regie-balk getriggerd (party-brede rust + cinematic).
// Vondsten voor de picker. Sjablonen laten we weg: die liggen nergens, dus je
// zet ze ook niet in een script.
async function _scriptLoadLoot(ch) {
  const state = _scriptPickerState[ch] || {};
  try { state.loot = ((await api.lootEvents()).events || []).filter(e => !e.sjabloon); }
  catch { state.loot = []; }
  _scriptPickerState[ch] = state;
  _refreshScriptSection(ch);
}

window._scriptAddKop = async (ch) => {
  const veld = document.getElementById(`script-kop-naam-${ch}`);
  const titel = veld?.value.trim();
  if (!titel) { veld?.focus(); return; }
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({ id: _scriptGenId(), type: 'kop', titel });
  await _scriptSave(ch, script);
};

window._scriptKopHernoem = async (ch, id, titel) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  const item = script.find(x => x.id === id);
  if (!item) return;
  item.titel = titel.trim();
  await _scriptSave(ch, script);
};

// De verborgen missies ophalen voor de kiezer. Alleen verborgen: wat al
// beschikbaar is, valt niet meer te onthullen.
async function _scriptPickerMissies(ch) {
  const st = _scriptPickers[ch];
  if (!st || st.missies !== undefined) return;
  st.missies = [];
  try {
    const [quests, fd] = await Promise.all([
      api.listQuests().catch(() => []),
      api.getFacties().catch(() => null),
    ]);
    const facties = fd?.facties || [];
    st.missies = (quests || [])
      .filter(q => (q.status || 'verborgen') === 'verborgen')
      .map(q => ({ ...q, factieNaam: facties.find(f => f.id === q.factieId)?.naam || '' }));
  } catch { st.missies = []; }
  _refreshScriptSection(ch);
}

window._scriptAddMissie = async (ch, missieId, naam) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({ id: _scriptGenId(), type: 'missie', missieId, name: naam });
  await _scriptSave(ch, script);
};

window._scriptAddLoot = async (ch, lootId, naam) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({ id: _scriptGenId(), type: 'loot', lootId, name: naam });
  await _scriptSave(ch, script);
};

// Zoeken in Spotify, met een korte pauze zodat niet elke toetsaanslag een
// verzoek wordt. Hetzelfde patroon als de andere zoekvelden in dit paneel.
let _muziekZoekTimer = null;
window._scriptMuziekZoek = (ch) => {
  clearTimeout(_muziekZoekTimer);
  _muziekZoekTimer = setTimeout(async () => {
    const q   = document.getElementById(`script-muziek-q-${ch}`)?.value.trim() || '';
    const bak = document.getElementById(`script-muziek-uitslag-${ch}`);
    if (!bak) return;
    if (q.length < 2) { bak.innerHTML = ''; return; }
    bak.innerHTML = '<p class="dm-hint">Zoeken…</p>';
    try {
      const r = await api.spotifyZoek(q);
      bak.innerHTML = r.length ? r.map(x => `
        <button class="dm-btn dm-btn-sm script-muziek-rij"
          onclick="window._scriptAddMuziek('${escArg(ch)}','${escArg(x.uri)}','${escArg(x.naam)}','${escArg(x.bij)}')">
          ${x.beeld ? `<img src="${esc(x.beeld)}" alt="">` : icon('music')}
          <span><b>${esc(x.naam)}</b>${x.bij ? ` — ${esc(x.bij)}` : ''}<br><small>${esc(x.soort)}</small></span>
        </button>`).join('') : '<p class="dm-hint">Niets gevonden.</p>';
    } catch (e) {
      bak.innerHTML = `<p class="dm-hint">${esc(e.message)}${/gekoppeld/i.test(e.message)
        ? ' Koppel Spotify bij Instellingen → Muziek.' : ''}</p>`;
    }
  }, 350);
};

window._scriptAddMuziek = async (ch, uri, naam, bij) => {
  const herhaal = !!document.getElementById(`script-muziek-herhaal-${ch}`)?.checked;
  const script  = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({ id: _scriptGenId(), type: 'muziek', uri, name: bij ? `${naam} — ${bij}` : naam, herhaal });
  await _scriptSave(ch, script);
};

window._scriptAddRust = async (ch, restType, locatie) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({ id: _scriptGenId(), type: 'rust', restType, locatie });
  await _scriptSave(ch, script);
};

// ── Brief-stap: opstellen (compose-modal) → bewaren als regie-stap ────────────
// Tijdens het spelen getriggerd vanuit de regie-balk: groot op de tablet
// (verzegelde envelop → klik zegel → volledige brief) + in Berichten bij spelers.
window._scriptBriefCompose = async (ch) => {
  let personages = [], groepenRes = [];
  try {
    [personages, groepenRes] = await Promise.all([
      api.listEntities('personages').catch(() => []),
      api.listGroups().catch(() => []),
    ]);
  } catch { /* ok */ }
  const spelers = personages.filter(p => p.subtype === 'speler');
  const npcs    = personages.filter(p => p.subtype !== 'speler');
  const groepen = groepenRes.groups || groepenRes || [];
  window._scriptBriefCtx = { ch, spelers, npcs, groepen };

  const body = `
    <div class="post-compose" style="display:flex;flex-direction:column;gap:10px">
      <div class="dm-form-row" style="gap:6px;flex-wrap:wrap;align-items:center">
        <label class="dm-form-label" style="min-width:60px">Aan</label>
        <select id="sbrief-ontvanger-type" class="dm-select" style="width:120px;flex-shrink:0"
          onchange="window._scriptBriefOntvangerTypeChange()">
          <option value="groep">Hele party</option>
          <option value="speler">Speler</option>
        </select>
        <select id="sbrief-ontvanger-groep" class="dm-select" style="flex:1;min-width:120px">
          <option value="">— Kies groep —</option>
          ${groepen.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}
        </select>
        <select id="sbrief-ontvanger-speler" class="dm-select hidden" style="flex:1;min-width:120px">
          <option value="">— Kies speler —</option>
          ${spelers.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
        </select>
      </div>
      <div class="dm-form-row" style="gap:6px;flex-wrap:wrap;align-items:center">
        <label class="dm-form-label" style="min-width:60px">Van</label>
        <input id="sbrief-afzender" type="text" class="dm-input" placeholder="Naam afzender (of anoniem)" style="flex:1;min-width:120px">
        <input id="sbrief-npc" type="text" class="dm-input" list="sbrief-npc-dl" autocomplete="off"
          placeholder="Koppel NPC…" style="flex:1;min-width:120px">
        <datalist id="sbrief-npc-dl">${npcs.map(n => `<option value="${esc(n.name || '')}"></option>`).join('')}</datalist>
      </div>
      <div class="dm-form-row" style="flex-direction:column;gap:4px">
        <label class="dm-form-label">Onderwerp</label>
        <input id="sbrief-titel" type="text" class="dm-input" placeholder="Onderwerp / titel van de brief" style="width:100%">
      </div>
      <div class="dm-form-row" style="flex-direction:column;gap:4px">
        <label class="dm-form-label">Datum (in de spelwereld)</label>
        <input id="sbrief-datum" type="text" class="dm-input" placeholder="bijv. 4 Grasmaand MDCCLXXII" style="width:100%">
      </div>
      <div class="dm-form-row" style="flex-direction:column;gap:4px">
        <label class="dm-form-label">Briefstijl</label>
        <select id="sbrief-thema" class="dm-select" style="width:100%">
          <option value="">Standaard perkament</option>
          <option value="ursula">Madame Ursula — lila brief</option>
          <option value="gock">De Gock — logo &amp; typemachine</option>
          <option value="tweespalt">De Tweespalt — haastig briefje</option>
          <option value="heeren">De Heeren van de Nacht — schaduwbrief</option>
        </select>
      </div>
      <div class="dm-form-row" style="flex-direction:column;gap:4px">
        <label class="dm-form-label">Inhoud</label>
        <textarea id="sbrief-tekst" class="dm-textarea" rows="6" placeholder="Schrijf de brief hier…"
          style="resize:vertical;font-family:'IM Fell English',serif;font-size:0.95rem"></textarea>
      </div>
      <div id="sbrief-status" class="bericht-status hidden"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">${icon('x')} Annuleren</button>
        <button class="dm-btn dm-btn-primary" onclick="window._scriptBriefSave('${escArg(ch)}')">${icon('mail')} Brief toevoegen</button>
      </div>
    </div>`;
  window.app.openModal('Brief opstellen', 'Verschijnt groot op de tablet + in Berichten bij de spelers', body);
};

window._scriptBriefOntvangerTypeChange = () => {
  const t = document.getElementById('sbrief-ontvanger-type')?.value;
  document.getElementById('sbrief-ontvanger-groep')?.classList.toggle('hidden', t !== 'groep');
  document.getElementById('sbrief-ontvanger-speler')?.classList.toggle('hidden', t !== 'speler');
};

window._scriptBriefSave = async (ch) => {
  const ctx = window._scriptBriefCtx || {};
  const ontvangerType = document.getElementById('sbrief-ontvanger-type')?.value || 'groep';
  const groepId  = document.getElementById('sbrief-ontvanger-groep')?.value || '';
  const spelerId = document.getElementById('sbrief-ontvanger-speler')?.value || '';
  const afzender = document.getElementById('sbrief-afzender')?.value.trim() || '';
  const npcNaam  = document.getElementById('sbrief-npc')?.value.trim() || '';
  const titel    = document.getElementById('sbrief-titel')?.value.trim() || '';
  const datum    = document.getElementById('sbrief-datum')?.value.trim() || '';
  const thema    = document.getElementById('sbrief-thema')?.value || '';
  const tekst    = document.getElementById('sbrief-tekst')?.value.trim() || '';
  const statusEl = document.getElementById('sbrief-status');
  const fout = (m) => { if (statusEl) { statusEl.textContent = m; statusEl.className = 'bericht-status bericht-status--err'; statusEl.classList.remove('hidden'); } };
  if (!tekst) return fout('Vul een briefinhoud in.');
  if (ontvangerType === 'groep'  && !groepId)  return fout('Kies een party/groep.');
  if (ontvangerType === 'speler' && !spelerId) return fout('Kies een speler.');
  const npc = npcNaam ? (ctx.npcs || []).find(n => (n.name || '').toLowerCase() === npcNaam.toLowerCase()) : null;
  const THEMA_AFZENDER = { ursula: 'De waarzegger', gock: 'De detective', tweespalt: 'Het gokhuis', heeren: 'De Heeren van de Nacht' };
  const afzenderDef = afzender || (thema ? THEMA_AFZENDER[thema] : '') || (npc ? npc.name : '');
  const spelerNaam = ontvangerType === 'speler' ? ((ctx.spelers || []).find(s => s.id === spelerId)?.name || 'Speler') : '';
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  script.push({
    id: _scriptGenId(), type: 'brief',
    ontvangerType, groepId: groepId || null, spelerId: spelerId || null, spelerNaam,
    titel, tekst, afzender: afzenderDef, datum, thema,
    entityId: npc ? npc.id : null, entityType: npc ? 'personages' : null,
  });
  await _scriptSave(ch, script);
  window.app.closeModal();
};

function _scriptGenId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

async function _scriptSave(ch, newScript) {
  if (!meta?.hoofdstukken?.[ch]) return;
  meta.hoofdstukken[ch].script = newScript;
  if (window.app?.state?.meta?.hoofdstukken?.[ch]) {
    window.app.state.meta.hoofdstukken[ch].script = newScript;
  }
  try {
    await api.saveAkteScript(ch, newScript);
  } catch (err) { console.warn('script save failed', err); }
  _refreshScriptSection(ch);
}

window._scriptAddImage = async (ch, sessieId, fileId, caption) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  if (script.some(x => x.type === 'image' && x.fileId === fileId)) return;
  script.push({ id: _scriptGenId(), type: 'image', sessieId, fileId, caption: caption || '' });
  await _scriptSave(ch, script);
};

window._scriptAddEntity = async (ch, entityType, entityId, name) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  if (script.some(x => x.type === 'entity' && x.entityId === entityId)) return;
  script.push({ id: _scriptGenId(), type: 'entity', entityType, entityId, name });
  await _scriptSave(ch, script);
};

window._scriptAddEncounter = async (ch, encounterId, name) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  if (script.some(x => x.type === 'encounter' && x.encounterId === encounterId)) return;
  script.push({ id: _scriptGenId(), type: 'encounter', encounterId, name });
  await _scriptSave(ch, script);
};

window._scriptRemove = async (ch, itemId) => {
  const script = (meta?.hoofdstukken?.[ch]?.script || []).filter(x => x.id !== itemId);
  await _scriptSave(ch, script);
};

// Onderschrift van een image-stap hernoemen (spelers zien dit bij een reveal).
// Raakt alleen deze script-stap, niet de mediabibliotheek-naam.
window._scriptRename = async (ch, itemId, caption) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  const item = script.find(x => x.id === itemId);
  if (!item || item.type !== 'image') return;
  const val = (caption || '').trim();
  if (val === (item.caption || '')) return; // niets veranderd → geen save/re-render
  item.caption = val;
  await _scriptSave(ch, script);
  // Spiegel het onderschrift naar de sessieLog-afbeelding. De server stuurt bij een
  // reveal img.caption van de sessieLog-entry mee (PUT /sessieLog/:id), niet de
  // caption van deze script-stap — zonder deze sync toont de tablet dus de oude,
  // uit de bestandsnaam afgeleide caption van de akte-importer.
  if (!item.sessieId || !item.fileId) return;
  try {
    const archief = await api.listArchief();
    const entry   = (archief.sessieLog || []).find(e => e.id === item.sessieId);
    if (!entry) return;
    // Legacy string[] meenemen in het genormaliseerde {id,caption,visible}-formaat.
    const images = (entry.images || []).map(img => {
      const base = typeof img === 'string' ? { id: img, caption: '', visible: true } : img;
      return base.id === item.fileId ? { ...base, caption: val } : base;
    });
    await api.updateSessieLog(item.sessieId, { images });
  } catch (err) {
    console.error('Onderschrift kon niet naar het logboek gesynct worden', err);
  }
};

window._scriptMove = async (ch, itemId, dir) => {
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  const idx = script.findIndex(x => x.id === itemId);
  if (idx < 0) return;
  const newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= script.length) return;
  [script[idx], script[newIdx]] = [script[newIdx], script[idx]];
  await _scriptSave(ch, script);
};

// ── Drag-and-drop herordenen van script-stappen (native HTML5; via het grip-handvat
// zodat het bewerkbare onderschrift-veld niet in de weg zit). Alleen desktop/muis. ──
let _scriptDragId = null;
function _scriptDragClear() {
  document.querySelectorAll('.script-item-wrap--dragging, .script-item-wrap--drop-before, .script-item-wrap--drop-after')
    .forEach(el => el.classList.remove('script-item-wrap--dragging', 'script-item-wrap--drop-before', 'script-item-wrap--drop-after'));
}
window._scriptDragStart = (ev, ch, id) => {
  _scriptDragId = id;
  const wrap = ev.target.closest('.script-item-wrap');
  wrap?.classList.add('script-item-wrap--dragging');
  ev.dataTransfer.effectAllowed = 'move';
  ev.dataTransfer.setData('text/plain', id);   // Firefox vereist data
  if (wrap) ev.dataTransfer.setDragImage(wrap, 16, 16);
};
window._scriptDragEnd = () => { _scriptDragId = null; _scriptDragClear(); };
window._scriptDragOver = (ev, overId) => {
  if (!_scriptDragId || _scriptDragId === overId) return;
  ev.preventDefault();
  ev.dataTransfer.dropEffect = 'move';
  const wrap = ev.currentTarget;
  const rect = wrap.getBoundingClientRect();
  const before = (ev.clientY - rect.top) < rect.height / 2;
  document.querySelectorAll('.script-item-wrap--drop-before, .script-item-wrap--drop-after')
    .forEach(el => el.classList.remove('script-item-wrap--drop-before', 'script-item-wrap--drop-after'));
  wrap.classList.add(before ? 'script-item-wrap--drop-before' : 'script-item-wrap--drop-after');
};
window._scriptDrop = async (ev, ch, overId) => {
  ev.preventDefault();
  const dragId = _scriptDragId;
  const wrap = ev.currentTarget;
  const rect = wrap.getBoundingClientRect();
  const before = (ev.clientY - rect.top) < rect.height / 2;
  _scriptDragId = null;
  _scriptDragClear();
  if (!dragId || dragId === overId) return;
  const script = [...(meta?.hoofdstukken?.[ch]?.script || [])];
  const from = script.findIndex(x => x.id === dragId);
  if (from < 0) return;
  const [moved] = script.splice(from, 1);            // eerst weghalen …
  const to = script.findIndex(x => x.id === overId); // … dan doel-index opnieuw bepalen
  if (to < 0) return;
  script.splice(before ? to : to + 1, 0, moved);
  await _scriptSave(ch, script);
};

// De instellingen van een akte zijn het tweede blad van het schrijfscherm (akte-blad.js).
window._editAkte = (ch) => window._akteSchrijf(ch, 'blad');

window._openSessieEditor = async (editId, voorAkte) => {
  const hk = meta?.hoofdstukken || {};
  let e = null;
  if (editId) {
    e = (archiefData.sessieLog || []).find(s => s.id === editId) || null;
  }

  // Fetch entity names per type for autocomplete
  logAllPersonageNames = [];
  logAllLocatieNames   = [];
  logAllVoorwerpNames  = [];
  try {
    const names = await api.allNames();
    logAllPersonageNames   = (names.personages   || []).slice().sort();
    logAllLocatieNames     = (names.locaties     || []).slice().sort();
    logAllOrganisatieNames = (names.organisaties || []).slice().sort();
    logAllVoorwerpNames    = (names.voorwerpen   || []).slice().sort();
    logAllDocNames         = (names.documenten   || []).slice().sort();
  } catch { /* ignore */ }

  logEditorTags = {
    nieuwPersonages:       e?.nieuwPersonages?.slice()       || [],
    terugkerendPersonages: e?.terugkerendPersonages?.slice() || [],
    nieuwLocaties:         e?.nieuwLocaties?.slice()         || [],
    terugkerendLocaties:   e?.terugkerendLocaties?.slice()   || [],
    organisaties:          e?.organisaties?.slice()          || [],
    voorwerpen:            e?.voorwerpen?.slice()            || [],
    docs:                  e?.docs?.slice()                  || [],
  };

  // Image state — existing images from entry (supports both legacy string[] and {id,caption,visible}[])
  logEditorImagesToDelete = [];
  logEditorImages = (e?.images || []).map(item => {
    const id      = typeof item === 'string' ? item : item.id;
    const caption = typeof item === 'string' ? '' : (item.caption || '');
    const visible = typeof item === 'string' ? true : (item.visible !== false);
    return { id, url: api.fileUrl(id), isNew: false, caption, visible };
  });


  const body = `<form id="sessie-form" class="space-y-4">
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label class="text-xs font-cinzel text-ink-dim font-bold tracking-wide">Akte</label>
        <div class="flex gap-1 mt-1">
          <select id="hk-select" name="hoofdstuk" class="flex-1 px-3 py-2 bg-room-bg border border-room-border rounded text-ink-bright focus:border-gold-dim focus:outline-none">
            <option value="">—</option>
            ${Object.entries(hk).sort(([,a],[,b]) => a.num - b.num).map(([k, v]) =>
              `<option value="${k}" ${(e?.hoofdstuk || voorAkte) === k ? 'selected' : ''}>${v.short}</option>`
            ).join('')}
          </select>
        </div>
        <p class="text-[10px] text-ink-faint italic mt-1">Nieuwe aktes maak je in <strong>Meesterkamer → Aktes</strong>.</p>
      </div>
      <div>
        <label class="text-xs font-cinzel text-ink-dim font-bold tracking-wide">Sessiedatum</label>
        <input type="date" name="datum" value="${esc(e?.datum || '')}"
          class="w-full mt-1 px-3 py-2 bg-room-bg border border-room-border rounded text-ink-bright focus:border-gold-dim focus:outline-none">
      </div>
    </div>
    <div>
      <label class="text-xs font-cinzel text-ink-dim font-bold tracking-wide">Korte samenvatting</label>
      <input name="korteSamenvatting" value="${esc(e?.korteSamenvatting || '')}"
        placeholder="Één zin die de sessie omschrijft..."
        class="w-full mt-1 px-3 py-2 bg-room-bg border border-room-border rounded text-ink-bright focus:border-gold-dim focus:outline-none">
    </div>
    <div>
      <label class="text-xs font-cinzel text-ink-dim font-bold tracking-wide">Citaat (optioneel)</label>
      <input name="citaat" value="${esc(e?.citaat || '')}"
        placeholder="Een opvallend citaat of motto uit deze sessie…"
        class="w-full mt-1 px-3 py-2 bg-room-bg border border-room-border rounded text-ink-bright focus:border-gold-dim focus:outline-none font-fell italic">
    </div>
    <div>
      <label class="text-xs font-cinzel text-ink-dim font-bold tracking-wide">Uitgebreide samenvatting</label>
      <div class="mt-1">
        ${fmtToolbar('ta_samenvatting')}
        <textarea id="ta_samenvatting" name="samenvatting" rows="12"
          onkeydown="window._fmtKey(event)"
          class="w-full px-3 py-2 bg-room-bg border border-room-border rounded text-ink-bright text-sm font-crimson focus:border-gold-dim focus:outline-none">${esc(e?.samenvatting || '')}</textarea>
      </div>
    </div>
    <div>
      <div class="text-xs font-cinzel text-ink-dim font-bold tracking-wide mb-2 pb-1 border-b border-room-border">\ud83d\udc64 Personages</div>
      <div class="grid grid-cols-2 gap-3">
        ${renderLogTagEditor('nieuwPersonages',       '\u2728 Nieuw',       'bg-gold/10 border-gold/30 text-gold')}
        ${renderLogTagEditor('terugkerendPersonages', '\ud83d\udd04 Terugkerend', 'bg-blue-ink/10 border-blue-ink/30 text-[#7ab0d4]')}
      </div>
    </div>
    <div>
      <div class="text-xs font-cinzel text-ink-dim font-bold tracking-wide mb-2 pb-1 border-b border-room-border">\ud83c\udff0 Locaties</div>
      <div class="grid grid-cols-2 gap-3">
        ${renderLogTagEditor('nieuwLocaties',       '\u2728 Nieuw',       'bg-green-wax/10 border-green-wax/30 text-green-wax')}
        ${renderLogTagEditor('terugkerendLocaties', '\ud83d\udd04 Terugkerend', 'bg-green-wax/10 border-green-wax/20 text-green-wax')}
      </div>
    </div>
    <div>
      <div class="text-xs font-cinzel text-ink-dim font-bold tracking-wide mb-2 pb-1 border-b border-room-border">\ud83c\udfdb\ufe0f Organisaties</div>
      ${renderLogTagEditor('organisaties', 'Organisaties', 'bg-seal/10 border-seal/30 text-seal')}
    </div>
    <div class="grid grid-cols-2 gap-3">
      ${renderLogTagEditor('voorwerpen', '\u2694\ufe0f Voorwerpen', 'bg-orange/10 border-orange/30 text-orange')}
      ${renderLogTagEditor('docs',       '\ud83d\udcdc Documenten', 'bg-purple-codex/15 border-purple-codex/35 text-purple-codex')}
    </div>
    <div>
      <div class="text-xs font-cinzel text-ink-dim font-bold tracking-wide mb-2">\ud83d\uddbc\ufe0f Afbeeldingen</div>
      <div id="log-img-preview" class="flex flex-wrap gap-2 mb-2 min-h-[2rem] items-center">
        <span class="text-xs text-ink-faint italic">Nog geen afbeeldingen</span>
      </div>
      <label class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-room-elevated border border-room-border rounded text-ink-dim text-sm hover:text-ink-bright cursor-pointer transition">
        + Toevoegen
        <input type="file" accept="image/*" multiple class="hidden" onchange="window._addLogImages(this.files)">
      </label>
    </div>
    <div class="flex gap-2 pt-2">
      <button type="submit" class="px-4 py-2 bg-gold-dim text-room-bg font-cinzel font-semibold rounded hover:bg-gold transition" title="Opslaan">${icon('save')}</button>
      ${editId ? `<button type="button" onclick="window._deleteSessie('${editId}')" class="px-4 py-2 bg-seal/20 text-seal rounded hover:bg-seal/40 transition" title="Verwijderen">${icon('trash')}</button>` : ''}
      <button type="button" onclick="window.app.closeModal()" class="px-4 py-2 bg-room-elevated text-ink-dim rounded hover:text-ink-bright transition" title="Annuleren">${icon('x')}</button>
    </div>
  </form>`;

  openModal(editId ? 'Sessieverslag bewerken' : 'Nieuw sessieverslag', 'Journaal-entry, gekoppeld aan een akte', body);

  // Init image thumbnails after modal is in DOM
  setTimeout(() => _refreshLogImages(), 0);

  document.getElementById('sessie-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = ev.target.querySelector('button[type=submit]');
    if (btn) { btn.disabled = true; btn.textContent = 'Bezig…'; }
    try {
      // Upload new images
      for (const img of logEditorImages) {
        if (img.isNew) await api.uploadFile(img.id, img.file);
      }
      // Delete removed images
      for (const id of logEditorImagesToDelete) {
        await api.deleteFile(id).catch(() => {});
      }
      const form = new FormData(ev.target);
      const payload = {
        hoofdstuk:             form.get('hoofdstuk'),
        datum:                 form.get('datum'),
        korteSamenvatting:     form.get('korteSamenvatting'),
        citaat:                form.get('citaat'),
        samenvatting:          form.get('samenvatting'),
        images:                logEditorImages.map(i => ({ id: i.id, caption: i.caption || '', visible: i.visible !== false })),
        nieuwPersonages:       logEditorTags.nieuwPersonages,
        terugkerendPersonages: logEditorTags.terugkerendPersonages,
        nieuwLocaties:         logEditorTags.nieuwLocaties,
        terugkerendLocaties:   logEditorTags.terugkerendLocaties,
        organisaties:          logEditorTags.organisaties,
        voorwerpen:            logEditorTags.voorwerpen,
        docs:                  logEditorTags.docs,
      };
      if (editId) await api.updateSessieLog(editId, payload);
      else await api.createSessieLog(payload);
      closeModal();
      renderLogboek();
      _akteBeheerChanged();   // Aktes-tab in de Meesterkamer mee verversen
    } catch (err) { alert('Fout: ' + err.message); }
  });
};

function renderLogTagEditor(field, label, chipCls) {
  return `
    <div>
      <div class="text-xs font-cinzel text-ink-dim font-bold tracking-wide mb-1">${label}</div>
      <div id="log-tags-${field}" class="flex flex-wrap gap-1 mb-1">
        ${logEditorTags[field].map(n => `
          <span class="px-2 py-0.5 text-xs rounded-full border font-crimson ${chipCls}">${esc(n)}
            <span class="cursor-pointer ml-1 opacity-70 hover:opacity-100" data-field="${field}" data-name="${esc(n)}" onclick="window._removeLogTag(this.dataset.field,this.dataset.name)">\u00d7</span>
          </span>
        `).join('')}
      </div>
      <div class="flex gap-1">
        <div class="flex-1 autocomplete-wrap">
          <input id="log-tag-input-${field}" placeholder="Naam..."
            class="w-full px-2 py-1 bg-room-bg border border-room-border rounded text-ink-bright text-sm focus:border-gold-dim focus:outline-none"
            oninput="window._showLogSuggestions('${field}')"
            onkeydown="window._handleLogTagKey(event,'${field}')">
          <div id="log-tag-suggestions-${field}" class="autocomplete-list"></div>
        </div>
        <button type="button" onclick="window._addLogTag('${field}')"
          class="px-2 py-1 bg-room-elevated border border-room-border rounded text-ink-dim text-sm hover:text-ink-bright">+</button>
      </div>
    </div>
  `;
}

const LOG_CHIP_CLS = {
  nieuwPersonages:       'bg-gold/10 border-gold/30 text-gold',
  terugkerendPersonages: 'bg-blue-ink/10 border-blue-ink/30 text-[#7ab0d4]',
  nieuwLocaties:         'bg-green-wax/10 border-green-wax/30 text-green-wax',
  terugkerendLocaties:   'bg-green-wax/10 border-green-wax/20 text-green-wax',
  organisaties:          'bg-seal/10 border-seal/30 text-seal',
  voorwerpen:            'bg-orange/10 border-orange/30 text-orange',
  docs:                  'bg-purple-codex/15 border-purple-codex/35 text-purple-codex',
};

window._addLogTag = (field, name) => {
  const input = document.getElementById(`log-tag-input-${field}`);
  const val = (name || input.value).trim();
  if (!val || logEditorTags[field].includes(val)) return;
  logEditorTags[field].push(val);
  input.value = '';
  window._hideLogSuggestions(field);
  refreshLogTags(field);
};

window._removeLogTag = (field, name) => {
  logEditorTags[field] = logEditorTags[field].filter(n => n !== name);
  refreshLogTags(field);
};

window._showLogSuggestions = (field) => {
  const input = document.getElementById(`log-tag-input-${field}`);
  const list = document.getElementById(`log-tag-suggestions-${field}`);
  const q = input.value.trim().toLowerCase();
  const POOL_MAP = {
    nieuwPersonages:       logAllPersonageNames,
    terugkerendPersonages: logAllPersonageNames,
    nieuwLocaties:         logAllLocatieNames,
    terugkerendLocaties:   logAllLocatieNames,
    organisaties:          logAllOrganisatieNames,
    voorwerpen:            logAllVoorwerpNames,
    docs:                  logAllDocNames,
  };
  const pool = POOL_MAP[field] || [];
  const names = pool.filter(n =>
    !logEditorTags[field].includes(n) && (!q || n.toLowerCase().includes(q))
  );
  if (names.length === 0) { list.classList.remove('open'); return; }
  list.innerHTML = names.slice(0, 12).map(n =>
    `<div class="autocomplete-item" onmousedown="window._addLogTag('${field}','${escArg(n)}')">${esc(n)}</div>`
  ).join('');
  list.classList.add('open');
};

window._hideLogSuggestions = (field) => {
  const list = document.getElementById(`log-tag-suggestions-${field}`);
  if (list) list.classList.remove('open');
};

window._handleLogTagKey = (ev, field) => {
  if (ev.key === 'Enter') { ev.preventDefault(); window._addLogTag(field); }
  if (ev.key === 'Escape') { window._hideLogSuggestions(field); }
};

function refreshLogTags(field) {
  const cls = LOG_CHIP_CLS[field];
  const container = document.getElementById(`log-tags-${field}`);
  if (!container) return;
  container.innerHTML = logEditorTags[field].map(n =>
    `<span class="px-2 py-0.5 text-xs rounded-full border font-crimson ${cls}">${esc(n)}
      <span class="cursor-pointer ml-1 opacity-70 hover:opacity-100" data-field="${field}" data-name="${esc(n)}" onclick="window._removeLogTag(this.dataset.field,this.dataset.name)">\u00d7</span>
    </span>`
  ).join('');
}

window._deleteSessie = async (id) => {
  if (!confirm('Hoofdstuk-entry verwijderen?')) return;
  await api.deleteSessieLog(id);
  closeModal();
  renderLogboek();
};
