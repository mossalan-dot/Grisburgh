/**
 * akte-blad.js — het tweede blad van een akte: alles wat geen verhaaltekst is.
 *
 * Titel, dag, banner, samenvatting voor de spelers, documenten, monsters en wat er te bereiken is.
 * Het stond in een los venster met een opslaanknop; nu ligt het naast de tekst en bewaart het
 * zichzelf (bewaren.js). Boven de streep staat wat rekent en geen scherm kent, eronder het scherm.
 */
import { api } from './api.js?v=336';
import { maakBewaarder } from './bewaren.js?v=1';
import { plat } from './akte-tafel.js?v=2';

const esc = s => window.app?.esc?.(s) ?? String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (...a) => window.icon(...a);

// ── Rekenen ─────────────────────────────────────────────────────────────────

/** Alleen de velden die anders zijn dan net. Zo raakt een tweede scherm zijn titel niet kwijt
 *  omdat jij hier de dag veranderde. */
export function anders(nu, vorige) {
  return Object.fromEntries(Object.entries(nu).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(vorige?.[k])));
}

/** Een lijst bewaren zonder die van een ander te overschrijven: wat jij erbij zette en weghaalde,
 *  toegepast op hoe hij er nú bij staat. */
export function lijstSamen(nu, vorige, daar) {
  const weg = new Set((vorige || []).filter(x => !nu.includes(x)));
  const erbij = nu.filter(x => !(vorige || []).includes(x));
  return [...new Set([...(daar || []).filter(x => !weg.has(x)), ...erbij])];
}

/** Welke van deze kaartjes noemt de tekst bij naam (`[[Naam]]` of `[[Naam|zoals getoond]]`)? */
export function genoemd(tekst, lijst) {
  const namen = new Set([...String(tekst || '').matchAll(/(!?)\[\[([^\][|\n]+)/g)].filter(m => !m[1]).map(m => plat(m[2])));
  return (lijst || []).filter(x => namen.has(plat(x.name)));
}

/** De beelden waar je een banner uit kunt kiezen: wat er bij de akte ligt, en wat er in de tekst staat. */
export function bannerKeuzes({ verslagen = [], tekst = '', gekozen = '', isBeeld = () => true }) {
  const id = (i) => typeof i === 'string' ? i : i?.id;
  const bij = verslagen.flatMap(v => (v.images || []).map(id)).filter(Boolean);
  const inTekst = [...String(tekst).matchAll(/!\[\[([^\]|\n]+)/g)].map(m => m[1].trim()).filter(isBeeld);
  return { eerste: bij[0] || '', alle: [...new Set([gekozen, ...bij, ...inTekst].filter(Boolean))] };
}

// ── Het scherm ──────────────────────────────────────────────────────────────
const FOCUS = '50% 30%';
let S = null;          // wat er nu op het blad staat
let el = null, doeMeld = () => {}, tekstNu = () => '';

let mislukt = 0;
const B = maakBewaarder({ wacht: 900, meld: (naam, stand, merk, fout) => { if (stand === 'fout') mislukt++; doeMeld(stand, fout); } });
const _hk = () => window.app?.state?.meta?.hoofdstukken?.[S?.ch] || {};
const _pad = (deel) => `/meta/akte/${encodeURIComponent(S.ch)}/${deel}`;
// Antwoordt de server, dan geldt dat ook voor de Aktes-tab en het logboek.
const _neem = (ch, d) => { const h = window.app?.state?.meta?.hoofdstukken; if (h?.[ch]) Object.assign(h[ch], d); };

B.registreer('kop', {
  lees: () => S && { num: S.num, title: S.title, dag: S.dag.trim(), bannerImg: S.bannerImg, bannerFocus: S.bannerFocus, spelersSamenvatting: S.samenvatting.trim() },
  stuur: async (nu, vorige) => {
    const { ch } = S, r = await api.saveHoofdstuk(encodeURIComponent(ch), anders(nu, vorige));
    const { tekst, ...kop } = r;   // de tekst heeft zijn eigen bewaarder
    _neem(ch, kop);
  },
});
B.registreer('bereik', {
  lees: () => S && { diensten: [...S.dienstDicht].sort(), entiteiten: [...S.winkelDicht].sort() },
  stuur: async (nu, vorige) => {
    const { ch } = S, daar = _hk().onbereikbaar || {};
    _neem(ch, { onbereikbaar: await api.put(_pad('bereikbaarheid'), {
      diensten: lijstSamen(nu.diensten, vorige.diensten, daar.diensten), entiteiten: lijstSamen(nu.entiteiten, vorige.entiteiten, daar.entiteiten) }) });
  },
});
for (const soort of ['documenten', 'monsters']) B.registreer(soort, {
  lees: () => S && [...S[soort]],
  stuur: async (nu, vorige) => { const { ch } = S; _neem(ch, await api.put(_pad(soort), { [soort]: lijstSamen(nu, vorige, _hk()[soort]) })); },
});
const _raak = (naam) => B.raak(naam, el?.querySelector('.ab'));

/** Alles wat nog onderweg is nu wegbrengen. Geeft `false` als er iets niet lukte. */
export async function bladBewaar() {
  const voor = mislukt;
  await B.alles();
  return mislukt === voor;
}
export function bladWeg() { S = null; el = null; if (window._fpOnChange === _focus) window._fpOnChange = null; }

function _focus(waarde) { if (!S) return; S.bannerFocus = waarde; _plaat(); _raak('kop'); }

const _banner = () => S.bannerImg || S.eerste;
function _plaat() {
  const p = el?.querySelector('.ab-plaat');
  if (!p) return;
  const b = _banner();
  p.classList.toggle('is-leeg', !b);
  p.style.backgroundImage = b ? `url('${api.thumbUrlBreed(b)}')` : '';
  p.style.backgroundPosition = S.bannerFocus || FOCUS;
  p.querySelector('.ab-plaat-nr').textContent = `Akte ${S.num}${S.dag.trim() ? ` · ${S.dag.trim()}` : ''}`;
  p.querySelector('.ab-plaat-titel').textContent = S.title || '';
}

function _beelden() {
  const vak = el?.querySelector('[data-ab="beelden"]');
  if (!vak) return;
  const { eerste, alle } = bannerKeuzes({ verslagen: S.verslagen, tekst: tekstNu(), gekozen: S.bannerImg, isBeeld: S.isBeeld });
  S.eerste = eerste;
  const nu = _banner();
  vak.innerHTML = `${alle.map(id => `<button type="button" class="ab-beeld${id === nu ? ' is-aan' : ''}" aria-pressed="${id === nu}" aria-label="Deze plaat als banner" data-id="${esc(id)}" style="background-image:url('${api.thumbUrl(id)}')"></button>`).join('')}
    <button type="button" class="dm-btn dm-btn-ghost" data-doe="kies">${icon('image')} ${alle.length ? 'Andere plaat kiezen' : 'Plaat kiezen'}</button>`;
}

const SOORT = {
  documenten: { een: 'een document', icoon: 'scroll-text', leeg: 'Nog geen documenten.' },
  monsters:   { een: 'een monster',  icoon: 'skull',       leeg: 'Nog geen monsters.' },
};
function _lijst(soort) {
  const vak = el?.querySelector(`[data-ab="${soort}"]`);
  if (!vak) return;
  const alle = S.alle[soort], van = (id) => alle.find(x => x.id === id), hier = S[soort].filter(van), k = SOORT[soort];
  // Een monster uit een gevecht van deze akte hoort er al bij; dat hoef je niet nog eens te koppelen.
  const via = soort === 'monsters' ? S.viaGevecht.filter(v => !hier.includes(v.id) && van(v.id)) : [];
  // Op naam en niet op id: twee monsters mogen hetzelfde heten.
  const er = new Set([...hier, ...via.map(v => v.id)].map(id => plat(van(id).name)));
  const suggestie = genoemd(tekstNu(), alle).filter(x => !er.has(plat(x.name)));
  vak.innerHTML = `
    ${hier.map(id => `<span class="ab-chip">${icon(k.icoon)}<b>${esc(van(id).name)}</b><button type="button" data-doe="eraf" data-soort="${soort}" data-id="${esc(id)}" aria-label="${esc(van(id).name)} loskoppelen" title="Loskoppelen">${icon('x')}</button></span>`).join('')}
    ${via.map(v => `<span class="ab-chip ab-chip--via" title="Komt voor in ${esc(v.gevecht)}">${icon('swords')}<b>${esc(van(v.id).name)}</b></span>`).join('')}
    ${suggestie.map(x => `<button type="button" class="ab-chip ab-chip--erbij" data-doe="erbij" data-soort="${soort}" data-id="${esc(x.id)}" title="Staat in je tekst. Tik om te koppelen.">${icon('plus')}<b>${esc(x.name)}</b></button>`).join('')}
    ${hier.length || via.length || suggestie.length ? '' : `<span class="ab-stil">${k.leeg}</span>`}`;
  const dl = document.getElementById(`ab-dl-${soort}`);
  if (dl) dl.innerHTML = alle.filter(x => !hier.includes(x.id)).map(x => `<option value="${esc(x.name)}"></option>`).join('');
}

function _bereikTel() {
  const vak = el?.querySelector('[data-ab="tel"]');
  if (!vak) return;
  const n = el.querySelectorAll('[data-bereik]:not(:checked)').length;
  vak.textContent = n ? `${n} dicht` : 'alles open';
}

const _deel = (kop, binnen, rechts = '') => `<section class="ab-deel"><h3>${kop}${rechts}</h3>${binnen}</section>`;
const _vink = (soort, id, naam, dicht) => `<label class="ab-vink"><input type="checkbox" data-bereik="${soort}" value="${esc(id)}"${dicht ? '' : ' checked'}><span>${esc(naam)}</span></label>`;
const _zoek = (soort) => `<input class="ab-veld ab-zoek" list="ab-dl-${soort}" data-zoek="${soort}" autocomplete="off" aria-label="Zoek ${SOORT[soort].een}" placeholder="Zoek ${SOORT[soort].een}"><datalist id="ab-dl-${soort}"></datalist>`;

function _teken() {
  el.innerHTML = `<div class="ab">
    <div class="ab-plaat"><span class="ab-plaat-nr"></span><span class="ab-plaat-titel"></span></div>
    <div class="ab-rij">
      <label class="ab-label ab-label--nr">Nummer<input class="ab-veld" type="number" min="1" inputmode="numeric" data-veld="num" value="${esc(S.num)}"></label>
      <label class="ab-label">Titel<input class="ab-veld" data-veld="title" value="${esc(S.title)}"></label>
    </div>
    <label class="ab-label">Dag in het verhaal<input class="ab-veld" data-veld="dag" value="${esc(S.dag)}"></label>
    ${_deel('Banner', `<div class="ab-beelden" data-ab="beelden"></div><div class="ab-focus">${window._fpBlokHtml?.({ src: _banner() ? api.fileUrl(_banner()) : '', value: S.bannerFocus || FOCUS }) ?? ''}</div>`)}
    ${_deel('Samenvatting voor de spelers', `${window._fmtToolbarHtml?.('ab-samenvatting') ?? ''}<textarea class="ab-veld" id="ab-samenvatting" data-veld="samenvatting" rows="7" aria-label="Samenvatting voor de spelers" onkeydown="window._fmtKey?.(event)">${esc(S.samenvatting)}</textarea>`)}
    ${_deel('Documenten', `<div class="ab-chips" data-ab="documenten"></div>${_zoek('documenten')}`)}
    ${_deel('Monsters', `<div class="ab-chips" data-ab="monsters"></div>${_zoek('monsters')}`)}
    ${_deel('Bereikbaar', `
      <div class="ab-knoppen"><button type="button" class="dm-btn dm-btn-ghost" data-doe="dicht">${icon('lock')} Alles dicht</button><button type="button" class="dm-btn dm-btn-ghost" data-doe="open">${icon('lock-open')} Alles open</button></div>
      ${S.diensten.length ? `<div class="ab-vinken">${S.diensten.map(d => _vink('dienst', d.id, d.naam, S.dienstDicht.has(d.id))).join('')}</div>` : ''}
      ${S.winkels.length ? `<h4>Winkels en verkopers</h4><div class="ab-vinken">${S.winkels.map(w => _vink('winkel', w.id, w.name, S.winkelDicht.has(w.id))).join('')}</div>` : ''}`, '<em data-ab="tel" aria-live="polite"></em>')}
  </div>`;
  _beelden(); _plaat(); _lijst('documenten'); _lijst('monsters'); _bereikTel();
  const merk = el.querySelector('.ab');
  for (const n of ['kop', 'bereik', 'documenten', 'monsters']) B.nul(n, merk);
}

function _zet(soort, id, aan) {
  const er = S[soort].includes(id);
  if (aan === er) return;
  S[soort] = aan ? [...S[soort], id] : S[soort].filter(x => x !== id);
  _lijst(soort); _raak(soort);
}
function _kiesUitZoek(inp, stil) {
  const naam = inp.value.trim(), soort = inp.dataset.zoek;
  if (!naam) return;
  const x = S.alle[soort].find(k => plat(k.name) === plat(naam));
  if (!x) { if (!stil) { inp.classList.add('dm-input--err'); setTimeout(() => inp.classList.remove('dm-input--err'), 900); } return; }
  inp.value = ''; _zet(soort, x.id, true);
}
function _kiesBanner(id) {
  // Een ander beeld heeft een ander midden, dus het oude punt zegt niets meer.
  if (id !== _banner()) S.bannerFocus = '';
  S.bannerImg = id;
  _beelden(); _plaat(); _raak('kop');
  const inp = el.querySelector('#fp-input'); if (inp) inp.value = S.bannerFocus || FOCUS;
  window._fpZetBron?.(id);
}

// Eén keer op het vak zelf: wat erin zit wordt telkens opnieuw getekend.
function _luister() {
  el.addEventListener('input', (e) => {
    if (!S) return;
    const t = e.target, v = t.dataset.veld;
    if (v) {
      // Leeg of half getypt: het oude nummer en de oude titel blijven gelden.
      if (v === 'num') { const n = parseInt(t.value, 10); if (n > 0) S.num = n; }
      else if (v === 'title') { if (t.value.trim()) S.title = t.value.trim(); }
      else S[v] = t.value;
      _plaat(); _raak('kop');
    }
    // Uit de lijst gekozen, niet zelf getypt: anders wordt "Goblin" al gekoppeld terwijl je Goblin Boss typt.
    if (t.dataset.zoek && (!e.inputType || e.inputType === 'insertReplacementText')) _kiesUitZoek(t, true);
  });
  el.addEventListener('change', (e) => {
    if (!S) return;
    const t = e.target;
    if (t.dataset.zoek) return _kiesUitZoek(t);
    if (t.dataset.bereik) {
      S[t.dataset.bereik === 'dienst' ? 'dienstDicht' : 'winkelDicht'][t.checked ? 'delete' : 'add'](t.value);
      _bereikTel(); return _raak('bereik');
    }
    if (t.dataset.veld === 'num') t.value = S.num;
    if (t.dataset.veld === 'title') t.value = S.title;
    if (t.dataset.veld) B.nu('kop');
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.zoek) { e.preventDefault(); _kiesUitZoek(e.target); } });
  // Een kaartje dat er intussen overheen openging kan de haak van de kiezer hebben overgenomen.
  for (const s of ['mousedown', 'touchstart']) el.addEventListener(s, (e) => { if (e.target.closest('.ab-focus')) window._fpOnChange = _focus; }, { capture: true, passive: true });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !S) return;
    if (b.classList.contains('ab-beeld')) return _kiesBanner(b.dataset.id);
    const { doe, soort, id } = b.dataset;
    if (doe === 'kies') window.mediaPicker?.open?.({ type: 'afbeelding', suggestedName: S.title, onSelect: (f) => { if (S) _kiesBanner(f); } });
    if (doe === 'erbij' || doe === 'eraf') { _zet(soort, id, doe === 'erbij'); }
    if (doe === 'dicht' || doe === 'open') {
      el.querySelectorAll('[data-bereik]').forEach(c => { c.checked = doe === 'open'; S[c.dataset.bereik === 'dienst' ? 'dienstDicht' : 'winkelDicht'][c.checked ? 'delete' : 'add'](c.value); });
      _bereikTel(); _raak('bereik');
    }
  });
}

/** Tekent het blad in `vak`. `tekst` geeft de tekst van dit moment, `meld` zet de regel bovenin. */
export async function openBlad(vak, { ch, tekst, isBeeld, meld }) {
  const nieuw = el !== vak;
  el = vak; tekstNu = tekst; doeMeld = meld;
  if (nieuw) _luister();
  // Wat hier nog niet weg is gaat voor: anders zet de verse stand hem terug.
  if (S?.ch === ch && !(await bladBewaar())) return;
  const leeg = (p) => p.catch(() => []);
  const lijst = (x, k) => Array.isArray(x) ? x : (x?.[k] || []);
  const [docs, pers, locs, mons, encs, archief] = await Promise.all([
    leeg(api.listEntities('documenten')), leeg(api.listEntities('personages')), leeg(api.listEntities('locaties')),
    leeg(api.listMonsters()), leeg(api.listEncounters()), api.listArchief().catch(() => ({}))]);
  if (el !== vak) return;   // intussen gesloten
  const m = window.app?.state?.meta || {}, a = m.hoofdstukken?.[ch] || {}, opNaam = (x, y) => String(x.name).localeCompare(String(y.name), 'nl');
  const dicht = a.onbereikbaar || {};
  S = {
    ch, num: a.num ?? 1, title: a.title || '', dag: a.dag || '', bannerImg: a.bannerImg || '', bannerFocus: a.bannerFocus || '', samenvatting: a.spelersSamenvatting || '',
    documenten: [...(a.documenten || [])], monsters: [...(a.monsters || [])],
    alle: { documenten: [...docs].sort(opNaam), monsters: [...lijst(mons, 'monsters')].sort(opNaam) },
    viaGevecht: [...new Map(lijst(encs, 'encounters').filter(e => e.akteId === ch).flatMap(e => (e.monsters || []).filter(r => r.monsterId).map(r => [r.monsterId, { id: r.monsterId, gevecht: e.name || 'een gevecht' }]))).values()],
    verslagen: (archief.sessieLog || []).filter(v => v.hoofdstuk === ch), eerste: '', isBeeld,
    // Facties sluiten niet: dat is geen plek waar je heen loopt.
    diensten: (window.DIENST_VOLGORDE || []).filter(k => k !== 'facties' && window._moduleAan?.(k) !== false).map(k => ({ id: k, naam: window._dienstNaam?.(k) || k })),
    winkels: [...pers.filter(e => window._heeftRol?.(e, 'verkoper')), ...locs.filter(e => e.data?.locType === 'Winkel')].sort(opNaam),
    dienstDicht: new Set(dicht.diensten || []), winkelDicht: new Set(dicht.entiteiten || []),
  };
  S.eerste = bannerKeuzes({ verslagen: S.verslagen }).eerste;
  _teken();
}
