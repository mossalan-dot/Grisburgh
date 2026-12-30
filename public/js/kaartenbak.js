// ════════════════════════════════════════════════════════════════════════════
//  DE KAARTENBAK — de kop, de indeling en het merkteken *Nieuw* van het archief
// ════════════════════════════════════════════════════════════════════════════
// Zes tabbladen met kaartjes delen één kop. Dit bestand geeft alleen strings en
// lijsten terug en haalt niets op: `render-campagne.js` (en `render-bestiarium.js`)
// leveren de kaartjes en hangen de knoppen eraan (`window._kb`).
//
//   kop()        de tabbladen met hun aantallen, het zoekveld en de knoppen
//   indeel()     dezelfde kaartjes, in groepen: op soort, gebied, rarity, …
//   sprongen()   de strook waarmee je naar een groep (of een letter) springt
//   merk(), nieuws()   wat er sinds je vorige bezoek veranderde

const icon = (n, o) => globalThis.window?.icon?.(n, o) || '';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const _nl = (a, b) => String(a).localeCompare(String(b), 'nl', { sensitivity: 'base', numeric: true });

export const TABS = [
  { id: 'archief',      label: 'Overzicht',    icoon: 'folder-open', begin: true },
  { id: 'personages',   label: 'Personages',   icoon: 'user' },
  { id: 'locaties',     label: 'Locaties',     icoon: 'castle' },
  { id: 'organisaties', label: 'Organisaties', icoon: 'landmark' },
  { id: 'voorwerpen',   label: 'Voorwerpen',   icoon: 'package' },
  // **Zegeningen & Gunsten is geen eigen bak maar een ingang.** Dezelfde
  // kaartjes als Voorwerpen, met het filter al gezet — 98 van de 288 zijn
  // Blessing of Boon, en die verdrinken de voorwerpenlijst. Hij stond in het
  // oude uitklapmenu; bij de overstap naar deze balk is hij blijven liggen en
  // was hij nergens meer te bereiken. Zo werd het ook gemeld.
  { id: 'zegeningen',   label: 'Zegeningen & Gunsten', icoon: 'sparkles' },
  { id: 'documenten',   label: 'Documenten',   icoon: 'scroll-text' },
  { id: 'bestiarium',   label: 'Bestiarium',   icoon: 'skull', dm: true },
];

/**
 * De tabbladen. `telling` is het aantal per tabblad, `treffers` alleen als er
 * gezocht wordt: dan zegt elk tabblad hoeveel hij vond, en neem je je zoekterm
 * mee als je erheen gaat. `nieuw` is hoeveel er sinds je vorige bezoek bij kwam.
 * De naslag gebruikt dezelfde balk met een eigen `lijst`; `haak` is dan het
 * object op `window` dat naar de knoppen luistert.
 */
export function tabs({ nu, dm = false, weg = [], telling = {}, treffers = null, nieuw = {}, lijst = TABS, haak = '_kb', naam = 'Archief' }) {
  return `<nav class="kb-tabs" aria-label="${naam}">${lijst
    .filter(t => (!t.dm || dm) && !weg.includes(t.id))
    .map(t => {
      const n = treffers ? treffers[t.id] : telling[t.id];
      const leeg = !!treffers && !t.begin && t.id !== nu && !n;
      return `<button type="button" class="kb-tab${t.id === nu ? ' is-aan' : ''}${leeg ? ' is-leeg' : ''}${treffers && n ? ' heeft-treffer' : ''}"
        data-kb="${t.id}" ${t.id === nu ? 'aria-current="page"' : ''} onclick="window.${haak}.naar('${t.id}')">
        ${icon(t.icoon, t.icoon === 'castle' ? { cls: 'icon-gi' } : undefined)}<span>${t.label}</span>${
        n === undefined || n === '' || n === null ? '' : `<b>${n}</b>`}${
        nieuw[t.id] ? `<i class="kb-stip" title="${nieuw[t.id]} nieuw"></i>` : ''}</button>`;
    }).join('')}</nav>`;
}

/** De hele kop: tabbladen, en eronder zoeken met de knoppen (`knoppen` is html). */
export function kop({ nu, zoek = '', woord = '', invoer = '', knoppen = '', ...rest }) {
  return `<div class="kb-kop section-banner--${nu}">${tabs({ nu, ...rest })}
    <div class="kb-balk">
      <div class="kb-zoek">${icon('search')}<input type="text" class="search-input" value="${esc(zoek)}"
        placeholder="Zoek ${esc(woord)}" aria-label="Zoek ${esc(woord)}" oninput="${invoer}">
        <button type="button" class="kb-wis${zoek ? '' : ' hidden'}" title="Zoekveld leegmaken" onclick="window.${rest.haak || '_kb'}.wis('${nu}')">${icon('x')}</button></div>
      ${knoppen}
    </div></div>`;
}

// ── Indelen ─────────────────────────────────────────────────────────────────
// De eerste keuze is hoe het tabblad opent. Wat een kaartje niet heeft (geen
// gebied, geen rarity) komt achteraan bij elkaar en niet in een groep zonder naam.
export const INDELING = {
  personages:   [['naam', 'Naam'], ['soort', 'Soort'], ['groep', 'Organisatie']],
  locaties:     [['gebied', 'Gebied'], ['soort', 'Soort'], ['naam', 'Naam']],
  organisaties: [['naam', 'Naam'], ['soort', 'Soort'], ['gebied', 'Gebied']],
  voorwerpen:   [['naam', 'Naam'], ['soort', 'Soort'], ['rarity', 'Rarity']],
  documenten:   [['naam', 'Naam'], ['soort', 'Soort']],
  bestiarium:   [['naam', 'Naam'], ['soort', 'Creature type'], ['cr', 'Challenge']],
};
export const keuzes = (type, dm) => [...(INDELING[type] || [['naam', 'Naam']]), ...(dm ? [['zicht', type === 'bestiarium' ? 'Kennis' : 'Zichtbaarheid']] : [])];

const RARITY = ['Artifact', 'Legendary', 'Very Rare', 'Rare', 'Uncommon', 'Common'];
const ZICHT = ['Zichtbaar', 'Vaag', 'Verborgen'], KENNIS = ['Volledig', 'Deels', 'Naam', 'Onbekend'];
const WIE = ['Party', 'Antagonisten', 'Verkopers', 'Goden', 'Dieren', 'Overige personages'];
const VAST = { rarity: RARITY, zicht: [...ZICHT, ...KENNIS], wie: WIE };

export const beginletter = (naam) => {
  const c = String(naam || '').replace(/^(de|het|'t|een)\s+/i, '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] || '';
  return /[a-z]/i.test(c) ? c.toUpperCase() : '#';
};

function _soortPersoon(e, heeftRol) {
  const s = String(e.subtype || '').toLowerCase();
  if (s === 'speler') return 'Party';
  if (heeftRol(e, 'antagonist')) return 'Antagonisten';
  if (heeftRol(e, 'verkoper')) return 'Verkopers';
  if (s.startsWith('god')) return 'Goden';
  return s === 'dier' ? 'Dieren' : 'Overige personages';
}

/** In welke groep hoort dit kaartje? Leeg = nergens. `h` levert wat alleen de app weet. */
export function groepVan(type, wijze, e, h = {}) {
  const d = e.data || {}, sb = e.statblock || {};
  if (wijze === 'naam') return beginletter(e.name);
  if (wijze === 'zicht') return type === 'bestiarium'
    ? ({ volledig: 'Volledig', deels: 'Deels', naam: 'Naam' }[e._niveau] || 'Onbekend')
    : ({ visible: 'Zichtbaar', vague: 'Vaag' }[e._visibility || 'visible'] || 'Verborgen');
  if (wijze === 'gebied') return d.wijk || '';
  if (wijze === 'rarity') return h.rarity?.(d.rariteit) || '';
  if (wijze === 'cr') return sb.cr != null && sb.cr !== '' ? `CR ${sb.cr}` : '';
  if (wijze === 'groep') return (e._hoortBij || []).find(r => r.type === 'organisaties' && r.name)?.name || '';
  if (type === 'personages') return _soortPersoon(e, h.heeftRol || (() => false));
  // "Large Beast" en "Beast (dog)" zijn allebei een Beast.
  if (type === 'bestiarium') {
    const t = String(sb.type || ''), m = WEZEN.exec(t);
    return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() : t.split(/[(,]/)[0].trim();
  }
  if (type === 'documenten') return h.docSoort?.(d.docType) || d.docType || '';
  return d.locType || d.orgType || d.itemType || '';
}

const WEZEN = /\b(aberration|beast|celestial|construct|dragon|elemental|fey|fiend|giant|humanoid|monstrosity|ooze|plant|undead)\b/i;
const _cr = (k) => { const m = /(\d+)(?:\/(\d+))?/.exec(k); return m ? Number(m[1]) / Number(m[2] || 1) : 999; };

/** Dezelfde kaartjes in groepen: `[{ kop, items }]`, in een volgorde die ergens op slaat. */
export function indeel(type, wijze, lijst, h = {}) {
  const bak = new Map();
  for (const e of lijst) {
    const k = groepVan(type, wijze, e, h) || '';
    if (!bak.has(k)) bak.set(k, []);
    bak.get(k).push(e);
  }
  const vast = wijze === 'soort' && type === 'personages' ? VAST.wie : VAST[wijze];
  const plek = (k) => { const i = vast ? vast.indexOf(k) : -1; return i < 0 ? 99 : i; };
  return [...bak].sort(([a], [b]) => (!a - !b) || plek(a) - plek(b)
      || (wijze === 'cr' ? _cr(a) - _cr(b) : 0) || _nl(a, b))
    .map(([k, items]) => ({ kop: k || REST[wijze] || 'Overig', items }));
}
const REST = { gebied: 'Zonder gebied', rarity: 'Zonder rarity', groep: 'Niet bij een organisatie', cr: 'Zonder challenge' };

/** Kop boven een groep. Bij *Naam* komt hij er niet: vijfentwintig letters zijn onrust. */
export const groepKop = (g, i) => `<h3 class="kb-groep" data-sprong="${i}">${esc(g.kop)}<span>${g.items.length}</span></h3>`;

/**
 * De strook onder de kop: hoe het ligt, en waar je heen kunt springen. Hij blijft
 * staan terwijl je scrolt. Bij een handjevol kaartjes is hij er niet.
 */
export function strook({ type, wijze, dm, groepen, aantal, zoekt = false }) {
  if (aantal < 8 || zoekt) return '';
  const opties = keuzes(type, dm);
  return `<label class="kb-indeling"><span>Op</span><select onchange="window._kb.indeling('${type}',this.value)">${
    opties.map(([v, l]) => `<option value="${v}"${v === wijze ? ' selected' : ''}>${l.toLowerCase()}</option>`).join('')}</select></label>
    ${groepen.length > 1 && aantal >= 16 ? `<div class="kb-sprongen${wijze === 'naam' ? ' kb-sprongen--letters' : ''}">${groepen.map((g, i) =>
      `<button type="button" onclick="window._kb.spring('${type}',${i})">${esc(g.kop)}</button>`).join('')}</div>` : ''}`;
}

// ── Nieuw sinds je vorige bezoek ────────────────────────────────────────────
// Per speler en per toestel onthouden we van elk kaartje wat je ervan zag: of je
// het echt kende, en hoeveel geheimen en roddels erop stonden. De server hoeft
// dit niet te weten; wat hij stuurt is al wat deze party kent.
const _aantal = (d, meer, een) => {
  const v = d?.[meer];
  if (Array.isArray(v)) return v.length;
  if (typeof v === 'string' && v.trim()) { try { const l = JSON.parse(v); if (Array.isArray(l)) return l.length; } catch { /* gewone tekst */ } }
  return String(d?.[een] || '').trim() ? 1 : 0;
};
export const merk = (e) => [
  (e._visibility || 'visible') === 'vague' ? 0 : 1,
  _aantal(e.data, 'geheimen', 'geheim'), _aantal(e.data, 'flavours', 'flavour')];

/** Wat is er nieuw aan dit kaartje? Een woord, of '' als je het zo al kende. */
export function nieuws(e, gezien) {
  if (!gezien) return '';
  const oud = gezien[e.id], nu = merk(e);
  if (!oud) return 'Nieuw';
  if (nu[0] > oud[0]) return 'Nu bekend';
  if (nu[1] > oud[1]) return 'Nieuw geheim';
  return nu[2] > oud[2] ? 'Nieuwe roddel' : '';
}

/** Het geheugen in `localStorage`. De eerste keer kent hij alles al: anders is alles nieuw. */
export function geheugen(sleutel, opslag = globalThis.localStorage) {
  let bak = {};
  try { bak = JSON.parse(opslag.getItem(sleutel) || '{}') || {}; } catch { bak = {}; }
  const bewaar = () => { try { opslag.setItem(sleutel, JSON.stringify(bak)); } catch { /* privémodus */ } };
  return {
    gezien: (type) => bak[type] || null,
    begin(type, lijst) {
      if (bak[type]) return;
      bak[type] = Object.fromEntries(lijst.map(e => [e.id, merk(e)])); bewaar();
    },
    zag(type, ...lijst) {
      const b = bak[type] ||= {}; let anders = false;
      for (const e of lijst) { const m = merk(e); if (String(b[e.id]) !== String(m)) { b[e.id] = m; anders = true; } }
      if (anders) bewaar();
      return anders;
    },
  };
}

/** Kort genoeg om op een dichte tegel te passen zonder dat hij afgekapt wordt? */
export const past = (tekst, max = 26) => String(tekst || '').trim().length <= max ? String(tekst || '').trim() : '';

/** De eerste regels van een brief, zonder zijn markeringen. */
export function inkijk(tekst, max = 90) {
  const r = String(tekst || '').split('\n').map(x => x.trim())
    .filter(x => x && !/^-{2,}(titel|handtekening)?-*$/.test(x))
    .map(x => x.replace(/^--\s*(.*?)\s*--$/, '$1').replace(/!\[\[[^\]]*\]\]/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/[*_~#=^]/g, '')).join(' ');
  if (r.length <= max) return r;
  return r.slice(0, max).replace(/\s+\S*$/, '') + '\u2026';
}
