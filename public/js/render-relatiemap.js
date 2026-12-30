import { api } from './api.js?v=334';

const esc  = s => window.app?.esc?.(s) ?? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const icon = (...a) => window.icon(...a);

// ── Afmetingen ──
const NODE_W = 108;
const NODE_H = 120;

// ── Draadkleurenpalet ──
const THREAD_COLORS = [
  '#cc2222', '#2244cc', '#228833', '#cc8800',
  '#882299', '#cc4488', '#336688', '#aa6633',
];

// ── Post-it kleuren ──
const POSTIT_COLORS = ['#d4c8a0','#b8a882','#9aaa88','#a4a8b0','#b0a09a','#c2b48a','#8a9898'];

// ── Hash voor deterministische stijl ──
function _hash(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
  return h;
}
const _rot        = id => (_hash(id) % 14) - 7;
const _isPostit   = id => (_hash(id) % 2) === 1;
const _postitColor = id => POSTIT_COLORS[_hash(id) % POSTIT_COLORS.length];

// ── Naam wrapping ──
function _nameLines(name, maxW = 13) {
  if (!name) return ['?'];
  if (name.length <= maxW) return [name];
  const words = name.split(' ');
  let l1 = '', l2 = '';
  for (const w of words) {
    if ((l1 ? l1 + ' ' + w : w).length <= maxW) l1 = l1 ? l1 + ' ' + w : w;
    else l2 = l2 ? l2 + ' ' + w : w;
  }
  if (l2.length > maxW + 2) l2 = l2.slice(0, maxW + 1) + '…';
  return l2 ? [l1, l2] : [l1];
}

// ── State ──
let _board        = { nodes: [], edges: [] };
let _svg          = null;
let _svgG         = null;
let _viewBox      = { x: 0, y: 0, w: 1200, h: 800 };
let _dragging       = null;
let _panning        = null;
let _saveTimer      = null;
let _suppressNext   = false;
let _selectedNode   = null;
let _pinchStartDist = 0;
let _pinchStartVB   = null;

const _nodeById = id => _board.nodes.find(n => n.id === id);
const _edgeById = id => _board.edges.find(e => e.id === id);

// ── Debounce ──
function _debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ── Hoofd export ──
export async function renderRelatiemap(containerEl) {
  const container = containerEl || document.getElementById('section-relatiemap');
  if (!container) return;

  // Bewaar selectie zodat het paneel intact blijft bij socket-refresh
  const prevSelected = _selectedNode;

  try {
    _board = await api.get('/party-board');
  } catch (err) {
    container.innerHTML = `<div class="rel-error">Kon prikbord niet laden: ${esc(String(err.message))}</div>`;
    return;
  }

  // Hergebruik bestaande DOM als die er al is (bij socket-refresh)
  const alreadyBuilt = !!document.getElementById('rel-svg');
  if (!alreadyBuilt) {
    container.innerHTML = `
    <!-- Zelfde balk als de andere tabbladen: naam links, de dingen die je hier
         doet ernaast (zoals de +-knoppen bij de kaarten), en de uitleg rechts.
         Dit blok had een eigen donkere balk met monospace-knoppen — ooit een
         bewuste "detectivebord"-stijl, maar naast de rest van de app is het
         vooral een breuk. -->
    <div class="rel-toolbar">
      <div class="rel-toolbar-left">
        <span class="rel-toolbar-label">${icon('pin')} Prikbord</span>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pbAddCard()" title="Kaartje op het bord prikken">${icon('plus')} Kaartje</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pbAddEdge()" title="Draad tussen twee kaartjes spannen">${icon('link')} Draad</button>
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pbOrganogram()" title="Alle leden van een organisatie in één keer op het bord">${icon('landmark')} Organogram</button>
      </div>
      <div class="rel-toolbar-right">
        <button class="dm-btn dm-btn-sm dm-btn-ghost" onclick="window._pbZoomFit()" title="Alles passend in beeld">${icon('maximize-2')}</button>
        ${window._helpBtn?.('prikbord') ?? ''}
      </div>
    </div>
    <div class="pb-layout">
      <div class="rel-canvas-wrap" id="rel-canvas-wrap">
        <svg id="rel-svg" class="rel-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <filter id="rel-shadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="2" dy="3" stdDeviation="3" flood-color="rgba(0,0,0,0.5)"/>
            </filter>
          </defs>
          <g id="rel-main-group">
            <g id="rel-edges-group"></g>
            <g id="rel-nodes-group"></g>
          </g>
        </svg>
      </div>
      <div class="pb-panel hidden" id="pb-panel"></div>
    </div>
    <div id="rel-tooltip" class="rel-tooltip"></div>
  `;
    _svg  = document.getElementById('rel-svg');
    _svgG = document.getElementById('rel-main-group');
    _attachSvgEvents();

    window._pbAddCard   = _openAddCardDialog;
    window._pbOrganogram = _openOrganogramDialog;
    window._pbAddEdge   = () => _openAddEdgeDialog(null);
    window._pbZoomFit   = () => _zoomFit();
    window._pbNodeClick = _onNodeClick;
    window._pbEdgeClick = _onEdgeClick;
  } // einde if (!alreadyBuilt)

  // Herstel selectie: als de node nog op het bord staat, behoud de keuze
  _selectedNode = prevSelected && _board.nodes.some(n => n.id === prevSelected)
    ? prevSelected : null;

  _renderGraph();
  if (!alreadyBuilt) {
    // Staat er iets buiten beeld, dan begin je met het hele bord in beeld.
    if (_board.nodes.some(n => n.x < _viewBox.x || n.y < _viewBox.y || n.x + NODE_W > _viewBox.x + _viewBox.w || n.y + NODE_H > _viewBox.y + _viewBox.h)) _zoomFit(true);
    window._bord?.spanDraden(_svg);
  }

  // Herstel paneel — maar niet als de gebruiker actief aan het typen is
  const active = document.activeElement;
  const userTyping = active && (
    active.id === 'pb-notes-ta' || active.id === 'pb-text-inp'
  );
  if (!userTyping) _renderPanel();
}

// ── SVG renderen ──
function _renderGraph() {
  if (!_svgG) return;
  const edgesG = document.getElementById('rel-edges-group');
  const nodesG = document.getElementById('rel-nodes-group');
  if (!edgesG || !nodesG) return;

  // ── Draden ──
  edgesG.innerHTML = _board.edges.map(ed => {
    const nA = _nodeById(ed.from);
    const nB = _nodeById(ed.to);
    if (!nA || !nB) return '';
    const ax   = nA.x + NODE_W / 2, ay = nA.y + 10;
    const bx   = nB.x + NODE_W / 2, by = nB.y + 10;
    const dist = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
    const sag  = Math.min(60, dist * 0.18);
    const d    = `M ${ax} ${ay} Q ${(ax + bx) / 2} ${(ay + by) / 2 + sag} ${bx} ${by}`;
    const col  = ed.color || '#cc2222';
    return `
      <g class="rel-edge" data-id="${esc(ed.id)}"
         onclick="window._pbEdgeClick('${escArg(ed.id)}',event)">
        <path d="${d}" stroke="${col}" stroke-width="2" fill="none" class="rel-edge-line"/>
        <path d="${d}" stroke="transparent" stroke-width="16" fill="none" class="rel-edge-hit"/>
      </g>`;
  }).join('');

  // ── Nodes ──
  nodesG.innerHTML = _board.nodes.map(node => {
    const sel      = _selectedNode === node.id;
    const hasNotes = !!node.notes;
    const rot      = _rot(node.id);
    const isEntity = !!node.entityId;
    const tf       = `translate(${node.x},${node.y}) rotate(${rot},${NODE_W / 2},${NODE_H / 2})`;
    const name     = node.entityName || node.text || '?';
    const lines    = _nameLines(name);

    if (isEntity) {
      // ── Polaroid ──
      const IMG_H      = 72;
      const isVague    = node.entityVisibility === 'vague';
      const isHidden   = !node.entityVisibility || node.entityVisibility === 'hidden';
      const isDeceased = !!node.entityDeceased;
      // Afbeelding alleen tonen als entiteit volledig zichtbaar is
      const showImg    = !isVague && !isHidden;
      const border     = sel ? '#c4a840' : isDeceased ? '#992222' : '#c8b88a';
      const bw         = sel ? 2.5 : isDeceased ? 1.5 : 0.8;

      // Afbeelding of silhouet
      // Het silhouet ligt er áltijd onder: valt de afbeelding weg (een kaartje
      // zonder portret geeft een 404), dan haalt `onerror` de <image> weg en
      // blijft het silhouet staan. Anders toont de browser daar zijn eigen
      // gebroken-plaatje-icoon, en dat leest als een storing in de app.
      const bodem = `<rect x="6" y="8" width="${NODE_W - 12}" height="${IMG_H}" rx="1" fill="#c4b48a"/>
           ${_silhouetSvg(node.entityType, NODE_W / 2, 8 + IMG_H / 2, 30)}`;
      const imgSvg = showImg
        ? `${bodem}
           <svg x="6" y="8" width="${NODE_W - 12}" height="${IMG_H}" overflow="hidden">
             <image href="${api.thumbUrl(node.entityId)}" width="${NODE_W - 12}" height="${IMG_H}"
                    preserveAspectRatio="xMidYMid slice" onerror="this.remove()"/>
           </svg>`
        : bodem;

      // Rood kruis voor overledenen (over de afbeelding heen)
      const crossSvg = isDeceased
        ? `<line x1="6" y1="8" x2="${NODE_W - 6}" y2="${8 + IMG_H}"
             stroke="rgba(200,25,25,0.88)" stroke-width="4" stroke-linecap="round"/>
           <line x1="${NODE_W - 6}" y1="8" x2="6" y2="${8 + IMG_H}"
             stroke="rgba(200,25,25,0.88)" stroke-width="4" stroke-linecap="round"/>`
        : '';

      return `
        <g class="rel-node${sel ? ' rel-node--selected' : ''}" data-id="${esc(node.id)}"
           transform="${tf}" style="cursor:pointer"
           onclick="window._pbNodeClick('${escArg(node.id)}',event)">
          <rect x="4" y="6" width="${NODE_W}" height="${NODE_H}" rx="2" fill="rgba(0,0,0,0.38)"/>
          <rect x="0" y="0" width="${NODE_W}" height="${NODE_H}" rx="2"
                fill="#f4eed6" stroke="${border}" stroke-width="${bw}"/>
          ${imgSvg}
          ${crossSvg}
          ${hasNotes ? `<use href="/img/icons.svg?v=37#icon-pencil" x="${NODE_W - 13}" y="3"
            width="9" height="9" style="color:#7a6040;pointer-events:none"/>` : ''}
          ${lines.length === 1
            ? `<text x="${NODE_W / 2}" y="${8 + IMG_H + 19}" text-anchor="middle" fill="#2a1a08"
                     style="font-family:'Courier New',monospace;font-size:9.5px;font-weight:bold;pointer-events:none">${esc(lines[0])}</text>`
            : `<text x="${NODE_W / 2}" y="${8 + IMG_H + 12}" text-anchor="middle" fill="#2a1a08"
                     style="font-family:'Courier New',monospace;font-size:9.5px;font-weight:bold;pointer-events:none">${esc(lines[0])}</text>
               <text x="${NODE_W / 2}" y="${8 + IMG_H + 25}" text-anchor="middle" fill="#2a1a08"
                     style="font-family:'Courier New',monospace;font-size:9.5px;font-weight:bold;pointer-events:none">${esc(lines[1])}</text>`
          }
          <circle cx="${NODE_W / 2}" cy="6" r="7" fill="#c82020" opacity="0.9"/>
          <circle cx="${NODE_W / 2 - 2.5}" cy="4" r="3" fill="rgba(255,255,255,0.45)"/>
        </g>`;
    } else {
      // ── Post-it (blanco) ──
      const bg   = _postitColor(node.id);
      const PH   = 88;
      const ofY  = (NODE_H - PH) / 2;
      const fold = 14;
      const sel_stroke = sel ? `style="stroke:#c4a840;stroke-width:2"` : '';
      return `
        <g class="rel-node${sel ? ' rel-node--selected' : ''}" data-id="${esc(node.id)}"
           transform="${tf}" style="cursor:pointer"
           onclick="window._pbNodeClick('${escArg(node.id)}',event)">
          <rect x="3" y="${ofY + 5}" width="${NODE_W}" height="${PH}" fill="rgba(0,0,0,0.25)"/>
          <polygon points="0,${ofY} ${NODE_W - fold},${ofY} ${NODE_W},${ofY + fold} ${NODE_W},${ofY + PH} 0,${ofY + PH}"
                   fill="${bg}" stroke="rgba(0,0,0,0.1)" stroke-width="0.5" ${sel_stroke}/>
          <polygon points="${NODE_W - fold},${ofY} ${NODE_W},${ofY + fold} ${NODE_W - fold},${ofY + fold}"
                   fill="rgba(0,0,0,0.18)"/>
          <rect x="${(NODE_W - 24) / 2}" y="${ofY - 5}" width="24" height="9" rx="2"
                fill="rgba(225,215,185,0.82)" stroke="rgba(180,155,110,0.5)" stroke-width="0.5"/>
          ${hasNotes ? `<use href="/img/icons.svg?v=37#icon-pencil" x="${NODE_W - 13}" y="${ofY + 5}"
            width="9" height="9" style="color:#7a6040;pointer-events:none"/>` : ''}
          ${lines.length === 1
            ? `<text x="${NODE_W / 2}" y="${ofY + PH / 2}" text-anchor="middle" dominant-baseline="middle"
                     fill="#1a1008" style="font-family:'Courier New',monospace;font-size:10px;font-weight:bold;pointer-events:none">${esc(lines[0])}</text>`
            : `<text x="${NODE_W / 2}" y="${ofY + PH / 2 - 7}" text-anchor="middle" dominant-baseline="middle"
                     fill="#1a1008" style="font-family:'Courier New',monospace;font-size:10px;font-weight:bold;pointer-events:none">${esc(lines[0])}</text>
               <text x="${NODE_W / 2}" y="${ofY + PH / 2 + 8}" text-anchor="middle" dominant-baseline="middle"
                     fill="#1a1008" style="font-family:'Courier New',monospace;font-size:10px;font-weight:bold;pointer-events:none">${esc(lines[1])}</text>`
          }
        </g>`;
    }
  }).join('');

  // Drag handlers
  document.querySelectorAll('.rel-node').forEach(n => n.addEventListener('mousedown', _onNodeMouseDown));

  // Tooltip bij draden
  const tooltip = document.getElementById('rel-tooltip');
  if (tooltip) {
    document.querySelectorAll('.rel-edge').forEach(el => {
      const ed = _edgeById(el.dataset.id);
      if (!ed?.label) return;
      el.addEventListener('mouseenter', e => {
        tooltip.textContent = ed.label;
        tooltip.classList.add('rel-tooltip--visible');
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 34) + 'px';
      });
      el.addEventListener('mousemove', e => {
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top  = (e.clientY - 34) + 'px';
      });
      el.addEventListener('mouseleave', () => tooltip.classList.remove('rel-tooltip--visible'));
    });
  }
}

// ── Node klik → zijpaneel ──
function _onNodeClick(id, e) {
  if (_suppressNext) { _suppressNext = false; return; }
  e?.stopPropagation();
  _selectedNode = _selectedNode === id ? null : id;
  _renderGraph();
  _renderPanel();
}

function _renderPanel() {
  const panel = document.getElementById('pb-panel');
  if (!panel) return;
  if (!_selectedNode) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
    return;
  }
  const node = _nodeById(_selectedNode);
  if (!node) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');
  const name = node.entityName || node.text || '';

  const panelVis      = node.entityVisibility;
  const panelShowImg  = node.entityId && panelVis === 'visible';
  const panelDeceased = !!node.entityDeceased;

  panel.innerHTML = `
    <div class="pb-panel-inner">
      ${node.entityId
        ? `<div class="pb-panel-img-wrap" style="position:relative">
             <div class="pb-panel-img pb-panel-img--vague">${_silhouetIcoon(node.entityType)}</div>
             ${panelShowImg
               ? `<img src="${api.thumbUrl(node.entityId)}" class="pb-panel-img pb-panel-img--boven"
                       alt="${esc(name)}" onerror="this.remove()">`
               : ''
             }
             ${panelDeceased ? `<div class="pb-panel-deceased-cross"></div>` : ''}
           </div>`
        : `<div class="pb-panel-blank-icon">${icon('scroll-text')}</div>`
      }
      <div class="pb-panel-name">${esc(name)}</div>
      ${node.entityId && node.entityType
        ? `<button class="pb-panel-meer-info"
             onclick="window._openDetail('${escArg(node.entityType)}','${escArg(node.entityId)}')">
             ${icon('clipboard-list')} Meer info
           </button>`
        : ''
      }
      ${!node.entityId
        ? `<div class="pb-panel-field">
             <label class="pb-panel-label">Omschrijving</label>
             <input class="pb-panel-input" id="pb-text-inp" value="${esc(node.text || '')}"
                    placeholder="Naam of beschrijving…">
           </div>`
        : ''
      }
      <div class="pb-panel-field">
        <label class="pb-panel-label">${icon('feather')} Aantekeningen</label>
        <textarea class="pb-panel-notes" id="pb-notes-ta"
          placeholder="Schrijf hier jullie notities…">${esc(node.notes || '')}</textarea>
      </div>
      <button class="pb-panel-remove" onclick="window._pbRemoveNode('${escArg(_selectedNode)}')">
        ${icon('trash')} Verwijder van bord
      </button>
    </div>
  `;

  const notesDebounced = _debounce(async val => {
    const n = _nodeById(_selectedNode);
    if (!n) return;
    n.notes = val;
    try { await api.put(`/party-board/node/${_selectedNode}`, { notes: val }); } catch {}
    _renderGraph();
  }, 800);

  const textDebounced = _debounce(async val => {
    const n = _nodeById(_selectedNode);
    if (!n) return;
    n.text = val;
    n.entityName = val;
    try { await api.put(`/party-board/node/${_selectedNode}`, { text: val }); } catch {}
    _renderGraph();
  }, 800);

  document.getElementById('pb-notes-ta')?.addEventListener('input', e => notesDebounced(e.target.value));
  document.getElementById('pb-text-inp')?.addEventListener('input', e => textDebounced(e.target.value));
}

window._pbRemoveNode = async id => {
  if (!confirm('Kaartje van het prikbord verwijderen?')) return;
  try {
    await api.delete(`/party-board/node/${id}`);
    _board.nodes = _board.nodes.filter(n => n.id !== id);
    _board.edges = _board.edges.filter(e => e.from !== id && e.to !== id);
    _selectedNode = null;
    _renderGraph();
    _renderPanel();
  } catch (err) { alert('Verwijderen mislukt: ' + err.message); }
};

// Een kaartje zonder portret — verborgen, vaag, of gewoon zonder plaatje —
// kreeg een groot vraagteken. Dat leest als een fout in de app; een silhouet
// van het soort kaartje zegt wél iets ("we weten dat hier een persoon hoort,
// alleen zijn gezicht nog niet"). `<use>` haalt de vorm uit dezelfde
// icons.svg-sprite als de rest van de app.
const _SILHOUET = { personages: 'user', locaties: 'map-pin', organisaties: 'building', voorwerpen: 'package' };
const _silhouetIcoon = (type) => icon(_SILHOUET[type] || 'hexagon');
function _silhouetSvg(type, cx, cy, maat) {
  const naam = _SILHOUET[type] || 'hexagon';
  // De sprite-symbolen tekenen met `currentColor`; kleur zetten gaat dus via
  // `color`, niet via `stroke` — die wordt door het symbool zelf overschreven.
  return `<use href="/img/icons.svg?v=37#icon-${naam}" x="${cx - maat / 2}" y="${cy - maat / 2}"
            width="${maat}" height="${maat}" opacity="0.34"
            style="color:#5a3c10;pointer-events:none"/>`;
}

// ── Kaartje toevoegen ──
// Een organisatie in één keer op het bord: de server bouwt het organogram met
// dezelfde filter als waarmee deze party het kaartje zou zien, dus geheime
// verbindingen en nog onbekende leden komen er niet in.
async function _openOrganogramDialog() {
  let entities = [];
  try { entities = await api.get('/party-board/entities'); } catch {}
  const orgs = entities.filter(e => e.type === 'organisaties');
  window.app.openModal('Organogram op het bord', '', `
    <div class="dm-feature-section" style="margin:0">
      ${orgs.length ? `
        <div class="pb-entity-list">
          ${orgs.map(o => `
            <button class="pb-entity-item" onclick="window._pbOrganogramKies('${escArg(o.id)}')">
              <span class="pb-entity-icon">${icon('landmark')}</span>
              <span class="pb-entity-name">${esc(o.name)}</span>
            </button>`).join('')}
        </div>`
        : '<p class="dm-hint">Deze party kent nog geen organisaties.</p>'}
    </div>`);

  window._pbOrganogramKies = async (id) => {
    try {
      const r = await api.post('/party-board/organogram', { organisatieId: id });
      window.app.closeModal();
      window._showToast?.(`${icon('landmark')} ${r.leden} leden op het bord gezet`, null, 4000);
    } catch (e) { alert('Inladen mislukt: ' + e.message); }
  };
}

async function _openAddCardDialog() {
  let entities = [];
  try { entities = await api.get('/party-board/entities'); } catch {}

  const onBoard   = new Set(_board.nodes.filter(n => n.entityId).map(n => n.entityId));
  const available = entities.filter(e => !onBoard.has(e.id));
  const kaartIcoon = t => t === 'personages' ? icon('user') : t === 'locaties' ? icon('map-pin') : icon('building');

  window.app.openModal('Kaartje toevoegen', '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="pb-zoek-rij">
        ${icon('search', { cls: 'pb-zoek-icoon' })}
        <input class="dm-input" id="pb-card-search" placeholder="Zoek persoon, locatie…"
               autofocus oninput="window._pbCardFilter(this.value)">
      </div>
      <div class="pb-entity-list" id="pb-entity-list">
        ${available.length
          ? available.map(e => `
            <button class="pb-entity-item"
                    data-name="${esc(e.name.toLowerCase())}"
                    onclick="window._pbSelectEntity('${escArg(e.id)}','${escArg(e.type)}')">
              <span class="pb-entity-icon">${kaartIcoon(e.type)}</span>
              <span class="pb-entity-name">${esc(e.name)}</span>
            </button>`).join('')
          : '<p class="dm-hint">Alle zichtbare kaartjes staan al op het bord.</p>'
        }
      </div>
    </div>
    <div class="dm-feature-section">
      <div class="dm-section-label">Of een blanco notitie</div>
      <div class="dm-feature-row">
        <input class="dm-input" id="pb-blank-text" placeholder="Omschrijving…"
               onkeydown="if(event.key==='Enter')window._pbAddBlank()">
        <button class="dm-btn dm-btn-primary" onclick="window._pbAddBlank()">${icon('plus')} Toevoegen</button>
      </div>
    </div>`);

  window._pbCardFilter = q => {
    const zoek = q.toLowerCase();
    document.querySelectorAll('.pb-entity-item').forEach(btn =>
      btn.classList.toggle('hidden', !btn.dataset.name.includes(zoek))
    );
  };

  window._pbSelectEntity = async (entityId, entityType) => {
    try {
      const node = await api.post('/party-board/node', { entityId, entityType });
      _board.nodes.push(node);
      _renderGraph();
      window.app.closeModal();
    } catch (err) {
      if (err.message?.includes('Al op het bord')) { alert('Dit kaartje staat al op het bord.'); return; }
      alert('Toevoegen mislukt: ' + err.message);
    }
  };

  window._pbAddBlank = async () => {
    const text = document.getElementById('pb-blank-text')?.value.trim();
    if (!text) { document.getElementById('pb-blank-text')?.focus(); return; }
    try {
      const node = await api.post('/party-board/node', { text });
      _board.nodes.push(node);
      _renderGraph();
      window.app.closeModal();
    } catch (err) { alert('Toevoegen mislukt: ' + err.message); }
  };
}

// ── Draad toevoegen / bewerken ──
function _openAddEdgeDialog(existing) {
  if (_board.nodes.length < 2) {
    alert('Voeg eerst minstens twee kaartjes toe aan het bord.');
    return;
  }

  const nodeOpts = side => _board.nodes.map(n => {
    const name = n.entityName || n.text || n.id;
    const sel  = existing?.[side] === n.id ? 'selected' : '';
    return `<option value="${esc(n.id)}" ${sel}>${esc(name)}</option>`;
  }).join('');

  const curColor = existing?.color || THREAD_COLORS[0];
  const swatches = THREAD_COLORS.map(c => `
    <button class="pb-color-swatch${c === curColor ? ' pb-color-swatch--active' : ''}"
      style="background:${c}" data-color="${c}" title="Touwkleur"
      onclick="window._pbPickColor('${c}')"></button>`).join('');

  window.app.openModal(existing ? 'Draad bewerken' : 'Draad leggen', '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="dm-form-row">
        <label class="dm-form-label">Van</label>
        <select id="pb-edge-from" class="dm-input">${nodeOpts('from')}</select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Naar</label>
        <select id="pb-edge-to" class="dm-input">${nodeOpts('to')}</select>
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Label</label>
        <input id="pb-edge-label" class="dm-input" value="${esc(existing?.label || '')}"
               placeholder="bijv. zijn vrienden">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label">Kleur touw</label>
        <div class="pb-color-swatches">${swatches}</div>
        <input type="hidden" id="pb-edge-color" value="${esc(curColor)}">
      </div>
    </div>
    <div class="dm-feature-row" style="justify-content:flex-end">
      ${existing ? `<button class="dm-btn dm-btn-danger"
        onclick="window._pbDeleteEdge('${escArg(existing.id)}')">${icon('trash')} Verwijderen</button>` : ''}
      <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Annuleren</button>
      <button class="dm-btn dm-btn-primary" onclick="window._pbSaveEdge('${escArg(existing?.id || '')}')">
        ${icon('save')} ${existing ? 'Opslaan' : 'Leggen'}</button>
    </div>`);

  window._pbPickColor = color => {
    document.getElementById('pb-edge-color').value = color;
    document.querySelectorAll('.pb-color-swatch').forEach(sw =>
      sw.classList.toggle('pb-color-swatch--active', sw.dataset.color === color)
    );
  };

  window._pbSaveEdge = async existingId => {
    const from  = document.getElementById('pb-edge-from')?.value;
    const to    = document.getElementById('pb-edge-to')?.value;
    const label = document.getElementById('pb-edge-label')?.value.trim();
    const color = document.getElementById('pb-edge-color')?.value;
    if (!from || !to || from === to) { alert('Kies twee verschillende kaartjes.'); return; }
    try {
      if (existingId) {
        await api.put(`/party-board/edge/${existingId}`, { label, color });
        const ed = _edgeById(existingId);
        if (ed) { ed.label = label; ed.color = color; }
      } else {
        const edge = await api.post('/party-board/edge', { from, to, label, color });
        _board.edges.push(edge);
      }
      window.app.closeModal();
      _renderGraph();
    } catch (err) { alert('Opslaan mislukt: ' + err.message); }
  };

  window._pbDeleteEdge = async id => {
    if (!confirm('Draad verwijderen?')) return;
    try {
      await api.delete(`/party-board/edge/${id}`);
      _board.edges = _board.edges.filter(e => e.id !== id);
      window.app.closeModal();
      _renderGraph();
    } catch (err) { alert('Verwijderen mislukt: ' + err.message); }
  };
}

// ── Edge klik → bewerken ──
function _onEdgeClick(id, e) {
  if (_suppressNext) { _suppressNext = false; return; }
  e?.stopPropagation();
  const ed = _edgeById(id);
  if (ed) _openAddEdgeDialog(ed);
}

// ── Drag & Drop ──
function _onNodeMouseDown(e) {
  window._bord?.stopReis();   // je pakt het zelf vast
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const id   = e.currentTarget.dataset.id;
  const node = _nodeById(id);
  if (!node) return;
  const svgRect = _svg.getBoundingClientRect();
  _dragging = {
    nodeId: id,
    startMX: e.clientX, startMY: e.clientY,
    origX: node.x,      origY: node.y,
    moved: false,
    scale: _viewBox.w / svgRect.width,
  };
}

function _onSvgMouseMove(e) {
  if (_dragging) {
    const dx = (e.clientX - _dragging.startMX) * _dragging.scale;
    const dy = (e.clientY - _dragging.startMY) * _dragging.scale;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) _dragging.moved = true;
    const nx = _dragging.origX + dx, ny = _dragging.origY + dy;
    const node = _nodeById(_dragging.nodeId);
    if (node) { node.x = nx; node.y = ny; }
    const el = _svgG.querySelector(`.rel-node[data-id="${CSS.escape(_dragging.nodeId)}"]`);
    if (el) el.setAttribute('transform',
      `translate(${nx},${ny}) rotate(${_rot(_dragging.nodeId)},${NODE_W / 2},${NODE_H / 2})`);
    _updateEdgesForNode(_dragging.nodeId);
    return;
  }
  if (_panning) {
    const dx = e.clientX - _panning.startX, dy = e.clientY - _panning.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) _panning.moved = true;
    const scale = _viewBox.w / _svg.getBoundingClientRect().width;
    _viewBox.x = _panning.origVBx - dx * scale;
    _viewBox.y = _panning.origVBy - dy * scale;
    _svg.setAttribute('viewBox', `${_viewBox.x} ${_viewBox.y} ${_viewBox.w} ${_viewBox.h}`);
  }
}

function _onSvgMouseUp() {
  if (_dragging) {
    if (_dragging.moved) {
      _suppressNext = true;
      clearTimeout(_saveTimer);
      _saveTimer = setTimeout(() => {
        const positions = {};
        _board.nodes.forEach(n => { positions[n.id] = { x: n.x, y: n.y }; });
        api.put('/party-board/positions', { positions }).catch(() => {});
      }, 1500);
    }
    _dragging = null;
  }
  if (_panning?.moved) _suppressNext = true;
  _panning = null;
}

function _onSvgMouseDown(e) {
  window._bord?.stopReis();   // je pakt het zelf vast
  if (e.button !== 0 || e.target.closest('.rel-node')) return;
  _panning = { startX: e.clientX, startY: e.clientY, origVBx: _viewBox.x, origVBy: _viewBox.y };
}

// ── Touch-ondersteuning ──
function _onSvgTouchStart(e) {
  window._bord?.stopReis();   // je pakt het zelf vast
  e.preventDefault();
  if (e.touches.length === 1) {
    const t      = e.touches[0];
    const nodeEl = e.target.closest('.rel-node');
    if (nodeEl) {
      const node = _nodeById(nodeEl.dataset.id);
      if (!node) return;
      const svgRect = _svg.getBoundingClientRect();
      _dragging = {
        nodeId: nodeEl.dataset.id,
        startMX: t.clientX, startMY: t.clientY,
        origX: node.x,      origY: node.y,
        moved: false,
        scale: _viewBox.w / svgRect.width,
      };
    } else {
      _panning = {
        startX: t.clientX, startY: t.clientY,
        origVBx: _viewBox.x, origVBy: _viewBox.y,
        moved: false,
      };
    }
  } else if (e.touches.length === 2) {
    _dragging = null;
    _panning  = null;
    const t1 = e.touches[0], t2 = e.touches[1];
    _pinchStartDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    _pinchStartVB   = { ..._viewBox };
  }
}

function _onSvgTouchMove(e) {
  e.preventDefault();
  if (e.touches.length === 1) {
    _onSvgMouseMove({ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY });
  } else if (e.touches.length === 2 && _pinchStartDist) {
    const t1   = e.touches[0], t2 = e.touches[1];
    const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const midX = (t1.clientX + t2.clientX) / 2;
    const midY = (t1.clientY + t2.clientY) / 2;
    const r    = _svg.getBoundingClientRect();
    const mx   = (midX - r.left) / r.width  * _pinchStartVB.w + _pinchStartVB.x;
    const my   = (midY - r.top)  / r.height * _pinchStartVB.h + _pinchStartVB.y;
    const fac  = _pinchStartDist / dist;
    _viewBox.w = _pinchStartVB.w * fac;
    _viewBox.h = _pinchStartVB.h * fac;
    _viewBox.x = mx - (midX - r.left) / r.width  * _viewBox.w;
    _viewBox.y = my - (midY - r.top)  / r.height * _viewBox.h;
    _svg.setAttribute('viewBox', `${_viewBox.x} ${_viewBox.y} ${_viewBox.w} ${_viewBox.h}`);
  }
}

function _onSvgTouchEnd(e) {
  const wasTap = (_dragging && !_dragging.moved) || (_panning && !_panning.moved);

  // Positie opslaan na verslepen kaartje
  if (_dragging?.moved) {
    clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => {
      const positions = {};
      _board.nodes.forEach(n => { positions[n.id] = { x: n.x, y: n.y }; });
      api.put('/party-board/positions', { positions }).catch(() => {});
    }, 1500);
  }

  _dragging       = null;
  _panning        = null;
  _pinchStartDist = 0;
  _pinchStartVB   = null;

  // Tik (geen beweging) → simuleer klik op het element onder de vinger
  if (wasTap && e.changedTouches.length) {
    const t      = e.changedTouches[0];
    const el     = document.elementFromPoint(t.clientX, t.clientY);
    const target = el?.closest('.rel-node, .rel-edge') || el;
    target?.dispatchEvent(new MouseEvent('click', {
      bubbles: true, cancelable: true,
      clientX: t.clientX, clientY: t.clientY,
      view: window,
    }));
  }
}

function _updateEdgesForNode(nodeId) {
  const edgesG = document.getElementById('rel-edges-group');
  if (!edgesG) return;
  edgesG.querySelectorAll('.rel-edge').forEach(el => {
    const ed = _edgeById(el.dataset.id);
    if (!ed || (ed.from !== nodeId && ed.to !== nodeId)) return;
    const nA   = _nodeById(ed.from);
    const nB   = _nodeById(ed.to);
    if (!nA || !nB) return;
    const ax   = nA.x + NODE_W / 2, ay = nA.y + 10;
    const bx   = nB.x + NODE_W / 2, by = nB.y + 10;
    const dist = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
    const sag  = Math.min(60, dist * 0.18);
    const d    = `M ${ax} ${ay} Q ${(ax + bx) / 2} ${(ay + by) / 2 + sag} ${bx} ${by}`;
    el.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
  });
}

function _attachSvgEvents() {
  if (!_svg) return;
  _svg.addEventListener('mousedown',   _onSvgMouseDown);
  _svg.addEventListener('mousemove',   _onSvgMouseMove);
  _svg.addEventListener('mouseup',     _onSvgMouseUp);
  _svg.addEventListener('mouseleave',  _onSvgMouseUp);
  _svg.addEventListener('wheel',       _onSvgWheel,       { passive: false });
  _svg.addEventListener('touchstart',  _onSvgTouchStart,  { passive: false });
  _svg.addEventListener('touchmove',   _onSvgTouchMove,   { passive: false });
  _svg.addEventListener('touchend',    _onSvgTouchEnd);
  _svg.addEventListener('touchcancel', _onSvgTouchEnd);
  const wrap = document.getElementById('rel-canvas-wrap');
  if (wrap) { _viewBox.w = wrap.clientWidth || 1200; _viewBox.h = wrap.clientHeight || 700; }
  _svg.setAttribute('viewBox', `${_viewBox.x} ${_viewBox.y} ${_viewBox.w} ${_viewBox.h}`);
}

function _onSvgWheel(e) {
  window._bord?.stopReis();   // je pakt het zelf vast
  e.preventDefault();
  const r   = _svg.getBoundingClientRect();
  const mx  = (e.clientX - r.left) / r.width  * _viewBox.w + _viewBox.x;
  const my  = (e.clientY - r.top)  / r.height * _viewBox.h + _viewBox.y;
  const fac = e.deltaY > 0 ? 1.12 : 0.89;
  _viewBox.w *= fac; _viewBox.h *= fac;
  _viewBox.x  = mx - (e.clientX - r.left) / r.width  * _viewBox.w;
  _viewBox.y  = my - (e.clientY - r.top)  / r.height * _viewBox.h;
  _svg.setAttribute('viewBox', `${_viewBox.x} ${_viewBox.y} ${_viewBox.w} ${_viewBox.h}`);
}

function _zoomFit(meteen) {
  if (!_svg || !_board.nodes.length) return;
  const pad  = (_svg.clientWidth || 800) < 640 ? 24 : 80;
  const minX = Math.min(..._board.nodes.map(n => n.x)) - pad;
  const minY = Math.min(..._board.nodes.map(n => n.y)) - pad;
  const maxX = Math.max(..._board.nodes.map(n => n.x)) + NODE_W + pad;
  const maxY = Math.max(..._board.nodes.map(n => n.y)) + NODE_H + pad;
  const zet = (v) => { _viewBox = v; _svg?.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); };
  const naar = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  if (window._bord && meteen !== true) window._bord.reis(_viewBox, naar, zet); else zet(naar);
}
