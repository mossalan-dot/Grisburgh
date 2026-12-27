// De kleine lettertjes: een Warlock vraagt zijn patron iets, en krijgt papier.
//
// De rol valt alleen verder open als je invult waar hij bij stilhoudt: aanvinken,
// een addertje pakken, een artikel schrappen, je duim zetten, en onderaan tekenen.
// Pas als het zegel erop zit gaat het verzoek naar de server; tot dan kost het niets.
// Wat er op papier staat komt uit clausules.js, de pen uit ganzenveer.js en het oog
// uit patron.js. Hier staan het scherm, de klank en het moment op tafel.
import { api } from './api.js?v=334';
import { reeks } from './sigil.js?v=4';
import { kijk, patronSvg, patronVan, zegel } from './patron.js?v=3';
import { handSvg, inkt, krabbel, lengte, maakPen } from './ganzenveer.js?v=2';
import { maakContract, stem } from './clausules.js?v=2';
import { isStil, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=6';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '', $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Klank ────────────────────────────────────────────────────────────────────
const KLANK = {
  kras: (c, u) => vlaag(c, u, { f: 2600 + Math.random() * 1900, q: 1.6, in: .012, duur: .09, vol: .13 }),
  vink: (c, u) => { vlaag(c, u, { f: 2300, q: 1.4, duur: .06, vol: .2 }); vlaag(c, u, { f: 3300, naar: 4600, q: 1.4, op: .07, duur: .13, vol: .22 }); },
  rol: (c, u) => { for (let i = 0; i < 9; i++) vlaag(c, u, { f: 900 + (i % 3) * 340, q: .6, op: i * .075 + Math.random() * .02, in: .02, duur: .12, vol: .13 - i * .008 }); toon(c, u, { f: 92, naar: 70, duur: .7, vol: .05, vorm: 'triangle' }); },
  terug: (c, u) => { vlaag(c, u, { f: 500, naar: 3400, q: .7, in: .5, duur: .95, vol: .3 }); for (let i = 0; i < 16; i++) vlaag(c, u, { f: 1700, q: 3, op: i * .055, duur: .025, vol: .1 }); },
  sis: (c, u) => { vlaag(c, u, { f: 5200, naar: 7400, q: 1.1, in: .06, duur: .42, vol: .16 }); vlaag(c, u, { f: 900, op: .38, duur: .06, vol: .4 }); toon(c, u, { f: 160, naar: 80, op: .38, duur: .12, vol: .2, vorm: 'triangle' }); },
  hup: (c, u) => toon(c, u, { f: 300, naar: 760, duur: .14, vol: .13, vorm: 'triangle' }),
  duim: (c, u, { i = 0 }) => { toon(c, u, { f: 74, naar: 52, duur: .17, vol: .26 }); toon(c, u, { f: 68, naar: 48, op: .19, duur: .19, vol: .18 }); if (i) vlaag(c, u, { f: 420, duur: .09, vol: .2 }); },
  zegel: (c, u) => { toon(c, u, { f: 118, naar: 38, duur: .5, vol: .5 }); vlaag(c, u, { f: 260, duur: .16, vol: .7 }); [220, 261.6, 329.6, 392].forEach((f, i) => toon(c, u, { f: f / 2, op: .16 + i * .05, in: .3, duur: 2.2, vol: .07, vorm: 'sawtooth' })); },
  mompel: (c, u) => { for (let i = 0; i < 4; i++) toon(c, u, { f: 82 + Math.random() * 34, naar: 70, op: i * .12, in: .03, duur: .12, vol: .09, vorm: 'sawtooth' }); },
};
const klank = (s, w = {}) => speel(KLANK[s], w);

// ── De stand ─────────────────────────────────────────────────────────────────
let _h = null, _keus = '', _C = null, _veld = -1, _bezig = false, _klaar = false, _auto = false, _ogen = null, _wie = '', _dobbels = 1, _vraag = {}, _pand = '', _hand = null, _el = 0, _nr = 0, _opruimen = [];
const warlock = () => _h?.kracht()?.klassen.find(k => k.id === 'warlock'), Q = () => warlock()?.lettertjes;
const _actie = (id = _keus) => warlock()?.acties.find(a => a.id === id), _gunsten = () => Q().gunsten.map(g => ({ ...g, a: _actie(g.id) }));
const aan = () => $('vz-overlay')?.classList.contains('sb-open'), naam = () => _h?.naam?.() || 'de Warlock', patron = () => patronVan(warlock()?.pad);
const _over = (a) => warlock().bronnen.find(b => b.key === a.bron)?.over ?? 0;
/** Waarom dit nu niet kan; leeg als het kan. */
function _mis(a = _actie()) {
  if (!a || a.beschikbaar) return '';
  if (a.waarom !== 'Niets meer over') return a.waarom === 'Loopt al' ? `${a.label} loopt al` : a.waarom;
  const kort = warlock().bronnen.find(b => b.key === a.bron)?.kort;
  return `${a.label} is op tot je volgende ${kort ? 'Short of Long Rest' : 'Long Rest'}`;
}

function _bouw() {
  if ($('vz-overlay')) return;
  const el = document.createElement('div'); el.id = 'vz-overlay'; el.className = 'sb-overlay pc-overlay vz-overlay';
  el.innerHTML = `
    <div class="pc-mist" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="sb-balk"><span class="vz-el" id="vz-el"></span><span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="vz-geluid"></button>${window._helpBtn?.('lettertjes') || ''}
      <button class="sb-balk-knop sb-balk-knop--icoon" id="vz-dicht" title="Sluiten" aria-label="Sluit het contract">${ic('x')}</button></span></div>
    <div class="vz-patron" id="vz-patron"></div>
    <p class="vz-zegt" id="vz-zegt" aria-live="polite"></p>
    <div class="pc-rol vz-rol" id="vz-rol"><div class="pc-stok"></div>
      <div class="pc-vel"><div class="pc-lees vz-lees" id="vz-lees"></div><div class="vz-uitslag" id="vz-uitslag" aria-live="polite"></div></div>
      <div class="pc-stok pc-stok--onder" id="vz-stok"></div></div>
    <button class="sb-balk-knop vz-voor" id="vz-voor">${ic('feather')} Teken voor me</button>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('vz-dicht', sluit); op('vz-geluid', () => { zetStil(!isStil()); _geluid(); klank('vink'); }); op('vz-voor', _voorMij); el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit(); const k = e.target.closest('[data-vz]'); if (!k || _bezig) return; const w = k.dataset.w;
    ({ keus: () => { _keus = w; _nieuw(); }, wie: () => { _wie = w; _kopBij(); }, dob: () => { _dobbels += +w; _kopBij(); }, weer: () => _nieuw(), begin: () => { if (_veld < 0) { e.target.closest('.vz-begin').hidden = true; _verder(); } } })[k.dataset.vz]?.();
  });
  el.addEventListener('input', (e) => { if (e.target.id === 'vz-vraag') _vraag[_keus] = e.target.value; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aan() && !$('modal-overlay')?.classList.contains('active')) sluit(); });
}
function _geluid() { const k = $('vz-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _zeg = (t, brom = true) => { const el = $('vz-zegt'); el.classList.remove('is-aan'); void el.offsetWidth; el.textContent = t; el.classList.add('is-aan'); if (brom) klank('mompel'); };
const _tel = () => { const s = `Nog ${_el} el`; $('vz-el').textContent = _klaar || !_C ? '' : _el > 0 ? s : 'Hier tekenen'; };

// ── Het papier ───────────────────────────────────────────────────────────────
/** Het bovenste stuk: wat je vraagt, voor wie, en hoeveel. */
function _kopHtml() {
  const a = _actie(), q = Q(), mis = _mis(a), p = patron(), v = _h.kracht().vijanden || [], knop = (w, l, is, soort, extra = '') => `<button data-vz="${soort}" data-w="${esc(w)}" aria-pressed="${is}">${esc(l)}${extra}</button>`;
  const max = Math.min(a.dobbels?.max || 1, _over(a)), g = q.gunsten.find(x => x.id === a.id);
  return `<h1>Verzoek</h1><p class="pc-tussen">van <b>${esc(naam())}</b> aan <b>${p.naam ? `de ${esc(p.naam)}` : 'een macht zonder naam'}</b></p>
    <div class="vz-gunsten" role="group" aria-label="Wat vraag je?">${_gunsten().map(x => knop(x.id, x.a.label, x.id === _keus, 'keus', x.a.beschikbaar ? '' : ' <i>op</i>')).join('')}</div>
    <p class="vz-regel">${a.formule ? `<b>${esc(a.formule)}</b> ` : ''}${esc(a.regel || (a.id === 'light' ? 'Kies hoeveel d6 je geeft' : ''))}</p>
    ${mis ? `<p class="vz-mis">${esc(mis)}</p>` : ''}
    ${a.doel === 'bondgenoot' ? `<div class="vz-wie">${q.leden.map(x => knop(x.id, x.naam, x.id === _wie, 'wie', x.ruimte === 0 ? ' <i>vol</i>' : '')).join('')}</div>` : ''}
    ${a.doel === 'vijand' ? (v.length ? `<div class="vz-wie">${v.map(x => knop(x.id, x.naam, x.id === _wie, 'wie')).join('')}</div>` : `<label class="vz-vraag">Op wie?<input id="vz-vraag" maxlength="60" autocomplete="off" value="${esc(_vraag[_keus] || '')}"></label>`) : ''}
    ${a.dobbels ? `<div class="vz-dob"><button data-vz="dob" data-w="-1" aria-label="Een dobbelsteen minder"${_dobbels > 1 ? '' : ' disabled'}>${ic('minus')}</button><b>${_dobbels}${esc(a.dobbels.die)}</b><button data-vz="dob" data-w="1" aria-label="Een dobbelsteen meer"${_dobbels < max ? '' : ' disabled'}>${ic('plus')}</button></div>` : ''}
    ${a.vraag ? `<label class="vz-vraag">${esc(a.vraag)}<input id="vz-vraag" maxlength="60" autocomplete="off" value="${esc(_vraag[_keus] || '')}"></label>` : ''}
    ${g?.tekst.length ? `<details class="vz-boek"><summary>De regel zelf</summary>${g.tekst.map(x => `<p><b>${esc(x.naam)}.</b> ${esc(x.tekst)}</p>`).join('')}${SRD}</details>` : ''}`;
}
function _kopBij() { const k = $('vz-kop'); if (k) { const open = k.querySelector('details')?.open; k.innerHTML = _kopHtml(); if (open) k.querySelector('details').open = true; } }

/** Een schoon vel voor wat er nu gekozen is. */
function _nieuw() {
  _nr++; _opruimen.splice(0).forEach(f => f()); _bezig = _klaar = _auto = false; _pand = ''; _hand = null; _dobbels = 1;
  const a = _actie(), q = Q(), p = patron(), mis = _mis(a), l = $('vz-lees');
  if (a.doel === 'bondgenoot') { if (!q.leden.some(x => x.id === _wie)) _wie = [...q.leden].sort((x, y) => (y.ruimte ?? 0) - (x.ruimte ?? 0))[0]?.id || ''; } else if (!(_h.kracht().vijanden || []).some(x => x.id === _wie)) _wie = a.doel === 'vijand' ? _h.kracht().vijanden?.[0]?.id || '' : '';
  if (a.vraag && _vraag[a.id] == null) _vraag[a.id] = q.arcana[a.id] || '';
  _C = mis ? null : maakContract({ patron: p.naam, stappen: q.gunsten.find(g => g.id === a.id).stappen, zaad: `${a.id}${Date.now()}` });
  l.innerHTML = `<header class="vz-kop" id="vz-kop">${_kopHtml()}</header>`; l.scrollTop = 0;
  $('vz-uitslag').className = 'vz-uitslag'; $('vz-uitslag').innerHTML = ''; $('vz-rol').classList.remove('is-klaar'); _veld = -1; _el = _C?.el || 0; $('vz-voor').hidden = !_C;
  _tel(); if (_C) l.insertAdjacentHTML('beforeend', `<button class="vz-begin" data-vz="begin">${ic('scroll-text')} Rol het contract uit</button>`); _zeg(stem(p.naam).hoi, false);
}

/** Rol door tot en met de volgende plek die ingevuld moet worden. */
function _verder() {
  const l = $('vz-lees'), van = _veld + 1, tot = _C.blokken.findIndex((b, i) => i >= van && b.soort === 'veld'); if (tot < 0) return;
  for (let i = van; i <= tot; i++) { const d = document.createElement('section'); d.className = 'vz-blok'; const b = _C.blokken[i]; d.innerHTML = `<div class="vz-nr">${b.nr ? `Artikel ${esc(b.nr)}` : ''}</div>${b.soort === 'artikel' ? `<p>${esc(b.tekst)}</p>` : `<div class="vz-veld vz-veld--${b.veld}"></div>`}`; l.append(d); }
  _veld = tot; const b = _C.blokken[tot], el = l.lastElementChild.lastElementChild; VELD[b.veld](el, b, _af(tot));
  const op = _C.blokken.slice(0, tot + 1).filter(x => x.soort === 'veld').length, n = _C.blokken.filter(x => x.soort === 'veld').length; _el = Math.round(_C.el * (1 - op / n));
  // Halverwege blijkt er een bijlage te zijn. Dat hoort zo.
  if (_C.bijlage && op === _C.bijlage && op > 1 && !_auto) { _el = Math.round(_C.el * 1.3); _zeg('Er zit nog een bijlage bij.'); }
  _tel(); _rol(l.scrollHeight, _auto ? 260 : 950);
}
let _raf = 0;
/** Schuif het papier naar `naar`; de onderste stok draait mee. */
function _rol(naar, duur) {
  const l = $('vz-lees'), van = l.scrollTop, doel = Math.max(0, Math.min(naar, l.scrollHeight - l.clientHeight)), t0 = performance.now(), stok = $('vz-stok'); cancelAnimationFrame(_raf);
  if (Math.abs(doel - van) < 4) return; if (rustig()) { l.scrollTop = doel; return; } klank(doel < van ? 'terug' : 'rol');
  const stap = (t) => { const f = Math.min(1, (t - t0) / duur), e = f < .5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2; l.scrollTop = van + (doel - van) * e; stok.style.setProperty('--draai', `${Math.round((l.scrollTop) * .5)}px`); if (f < 1) _raf = requestAnimationFrame(stap); };
  _raf = requestAnimationFrame(stap); setTimeout(() => { if (Math.abs(l.scrollTop - doel) > 4 && l.isConnected) l.scrollTop = doel; }, duur + 200);
}
/** Wat er gebeurt als plek `i` ingevuld is: één keer, en alleen als hij nog aan de beurt was. */
function _af(i) {
  const nr = _nr; let gedaan = false;
  return () => { if (gedaan || nr !== _nr || i !== _veld) return false; gedaan = true; const el = $('vz-lees').lastElementChild; el.classList.add('vz-af'); const r = el.getBoundingClientRect(); _ogen?.schrik(r.x + r.width / 2, r.y + 20); if (!_auto) setTimeout(() => { if (nr === _nr && _veld === i && _C.blokken[i].veld !== 'hand') _verder(); }, 520); return true; };
}

// ── Wat er in te vullen valt ─────────────────────────────────────────────────
// Elk veld tekent zichzelf in `el` en roept `af()` als het goed is. `el._vul()` doet het
// voor je: daarmee werkt "Teken voor me", en wie met het toetsenbord speelt.
const HAAK = '<svg viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="M7 21C11 24 14 29 16 34 20 21 27 11 38 3"/></svg>';
const doos = (tekst, i = 0) => `<button class="vz-vink" data-i="${i}" aria-pressed="false"><span>${HAAK}</span><em>${esc(tekst)}</em></button>`;
const zet = (k, is = true) => { k.setAttribute('aria-pressed', is); };
const VELD = {
  vink(el, b, af) { el.innerHTML = doos(b.tekst); const k = el.firstChild; el._vul = () => { zet(k); klank('vink'); af(); }; k.addEventListener('click', el._vul); },
  vinken(el, b, af) {
    el.innerHTML = b.regels.map(doos).join(''); const l = [...el.children]; let plaag = true;
    const kijkNa = () => { if (!l.every(k => k.getAttribute('aria-pressed') === 'true')) return; if (plaag && !_auto) { plaag = false; const nr = _nr; setTimeout(() => { if (nr !== _nr || _auto) return; zet(l[b.los], false); l[b.los].classList.add('is-los'); klank('hup'); _zeg('Deze liet los. Drukt u iets harder?'); }, 330); return; } af(); };
    l.forEach(k => k.addEventListener('click', () => { const is = k.getAttribute('aria-pressed') !== 'true'; if (el.parentNode.classList.contains('vz-af')) return; zet(k, is); klank('vink'); if (is) kijkNa(); }));
    el._vul = () => { plaag = false; l.forEach(k => zet(k)); klank('vink'); af(); };
  },
  // Het verkeerde antwoord laat zich niet aanvinken: het springt weg, en na drie keer is het op.
  wijk(el, b, af) {
    el.innerHTML = `<p>${esc(b.vraag)}</p><div class="vz-wijk">${doos(b.ja)}${doos(b.nee, 1)}</div>`; const [ja, nee] = el.querySelectorAll('.vz-vink'), veld = el.querySelector('.vz-wijk'); let n = 0, laatst = 0;
    const weg = (e) => {
      e?.preventDefault(); if (n > 3 || performance.now() - laatst < 170 || el.parentNode.classList.contains('vz-af')) return; laatst = performance.now(); n++; klank('hup');
      if (n > 3) { nee.style.transform = ''; nee.disabled = true; nee.querySelector('em').textContent = `${b.nee} (uitverkocht)`; _zeg('Dat antwoord voeren wij niet meer.'); return; }
      const ruim = veld.clientWidth - nee.offsetWidth - nee.offsetLeft, x = [ruim * .9, -nee.offsetLeft * .55, ruim * .45][n - 1], y = [30, -26, 38][n - 1]; nee.style.transform = `translate(${Math.round(x)}px, ${y}px) rotate(${[7, -9, 4][n - 1]}deg)`;
    };
    nee.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') weg(e); }); nee.addEventListener('pointerdown', weg); nee.addEventListener('click', weg);
    el._vul = () => { zet(ja); klank('vink'); af(); }; ja.addEventListener('click', el._vul);
  },
  onderpand(el, b, af) {
    el.innerHTML = `<p>De Warlock laat als onderpand achter:</p>${b.keuzes.map(doos).join('')}`; const l = [...el.querySelectorAll('.vz-vink')];
    const kies = (k) => { if (el.classList.contains('is-gekozen')) return; el.classList.add('is-gekozen'); zet(k); _pand = b.keuzes[+k.dataset.i]; klank('vink'); af(); };
    l.forEach(k => k.addEventListener('click', () => kies(k))); el._vul = () => kies(l[Math.floor(Math.random() * l.length)]);
  },
  // Een addertje onder het gras. Hij kronkelt tussen de regels door; tik hem aan.
  adder(el, b, af) {
    el.innerHTML = `<p class="vz-klein">${esc(b.voor)} <s>${esc(b.weg)}</s></p><button class="vz-adder" aria-label="Pak het addertje"><svg viewBox="0 0 120 26"><path class="vz-adder-lijf"/><path class="vz-adder-rug"/><g class="vz-adder-kop"><path d="M0-4.600C6-5 11-3 12 0 11 3 6 5 0 4.600Z"/><circle cx="7" cy="-1.600" r=".9"/><path class="vz-tong" d="M12 0H17M17 0L20-2M17 0L20 2"/></g></svg></button><small class="vz-hint">Er zit een addertje onder het gras.</small>`;
    const k = el.querySelector('.vz-adder'), [lijf, rug] = k.querySelectorAll('.vz-adder-lijf, .vz-adder-rug'), kop = k.querySelector('.vz-adder-kop'), klein = el.querySelector('.vz-klein'), los = reeks(b.voor); let loopt = true, x = 20, kant = 1, y = 0, regel = 1, laatst = 0;
    const teken = (t) => {
      const p = []; for (let i = 0; i <= 24; i++) { const s = i / 24, X = 8 + s * 92; p.push([X, 13 + Math.sin(s * 9.5 - t * .007 * 1) * (6.2 - s * 2.4)]); } const d = `M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}`; lijf.setAttribute('d', d); rug.setAttribute('d', d);
      const [q, r] = [p.at(-2), p.at(-1)]; kop.setAttribute('transform', `translate(${r[0].toFixed(1)} ${r[1].toFixed(1)}) rotate(${(Math.atan2(r[1] - q[1], r[0] - q[0]) * 57).toFixed(0)})`);
    };
    const plaats = () => { k.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scaleX(${kant})`; };
    const stap = (t) => { if (!loopt || !k.isConnected) return; const dt = Math.min(50, t - (laatst || t)); laatst = t; const H = klein.offsetHeight, B = klein.offsetWidth; x += kant * dt * .062; if (x > B + 10 || x < -130) { const n = Math.max(1, Math.round(H / 19)); regel = (regel + 1 + Math.floor(los() * (n - 1))) % n; kant = -kant; } y = Math.max(-6, Math.min(H - 26, regel * 19 - 4)); teken(t); plaats(); requestAnimationFrame(stap); };
    y = 15; teken(0); plaats(); if (!rustig()) requestAnimationFrame(stap); _opruimen.push(() => { loopt = false; });
    el._vul = () => { if (!loopt) return; loopt = false; k.classList.add('is-dood'); el.classList.add('is-geschrapt'); klank('sis'); if (!_auto) _zeg(stem(patron().naam).au); af(); }; k.addEventListener('pointerdown', (e) => { e.preventDefault(); el._vul(); }); k.addEventListener('click', () => el._vul());
  },
  // Haal de pen over de zin: wat je doorstreept wordt vervangen.
  schrap(el, b, af) {
    el.innerHTML = `<div class="vz-schrap" tabindex="0" role="button" aria-label="Streep door: ${esc(b.oud)}"><p>${esc(b.oud)}</p><svg></svg></div><p class="vz-pen">${esc(b.nieuw)}</p><small class="vz-hint">Haal hier een streep door.</small>`;
    const vak = el.firstChild, svg = vak.querySelector('svg'), pad = document.createElementNS('http://www.w3.org/2000/svg', 'path'); let p = null, klaar = false, sinds = 0; svg.append(pad); pad.setAttribute('class', 'gv-inkt');
    const plek = (e) => { const r = vak.getBoundingClientRect(); return [Math.round(e.clientX - r.x), Math.round(e.clientY - r.y)]; }, breed = () => { const x = p.filter((v, i) => i % 2 === 0); return Math.max(...x) - Math.min(...x); };
    const klaarMee = () => { if (klaar) return; klaar = true; p = null; el.classList.add('is-geschrapt'); if (!_auto) _zeg(stem(patron().naam).au); af(); };
    vak.addEventListener('pointerdown', (e) => { if (klaar) return; e.preventDefault(); try { vak.setPointerCapture(e.pointerId); } catch { /* oude browser */ } p = plek(e); });
    vak.addEventListener('pointermove', (e) => { if (!p || klaar) return; const q = plek(e); if (Math.hypot(q[0] - p.at(-2), q[1] - p.at(-1)) < 3) return; p.push(...q); pad.setAttribute('d', inkt([p], { dik: 4 })); if (performance.now() - sinds > 80) { sinds = performance.now(); klank('kras'); } if (breed() > Math.min(300, vak.clientWidth) * .5) klaarMee(); });
    const los = () => { if (p && !klaar) { p = null; pad.setAttribute('d', ''); } }; vak.addEventListener('pointerup', los); vak.addEventListener('pointercancel', los);
    el._vul = () => { if (klaar) return; const y = vak.clientHeight / 2; pad.setAttribute('d', inkt([[4, y + 3, vak.clientWidth * .4, y - 4, vak.clientWidth * .72, y + 3]], { dik: 4 })); klank('kras'); klaarMee(); }; vak.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el._vul(); } });
  },
  paraaf(el, b, af) {
    el.innerHTML = '<div class="vz-parafen"><p>Paraaf van de Warlock, voor gelezen:</p><svg class="vz-paraaf" viewBox="0 0 120 70" tabindex="0" role="button" aria-label="Zet je paraaf"></svg></div>'; const svg = el.querySelector('svg');
    const pen = maakPen(svg, { dik: 3, kras: () => klank('kras'), na: (s) => { if (lengte(s) > 45) { pen.stop(); af(); } } });
    el._vul = () => { pen.stop(); const k = krabbel(naam().split(/\s+/).map(w => w[0]).join('') || 'W', { b: 120, h: 70 }); svg.querySelector('path').setAttribute('d', inkt(k, { dik: 3 })); klank('kras'); af(); }; svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el._vul(); } });
  },
  // Houd je duim stil tot de afdruk erin staat.
  duim(el, b, af) {
    const id = `vz-d${_nr}-${_veld}`, ring = Array.from({ length: 9 }, (_, i) => { const r = 5 + i * 5; return `<path d="M${-r * .8} ${r * .9 + 4}C${-r * 1.06} ${-r * .5} ${-r * .5} ${-r * 1.15} 0 ${-r * 1.15}S${r * 1.06} ${-r * .4} ${r * .82} ${r + 6}"/>`; }).join('');
    el.innerHTML = `<div class="vz-parafen"><p>Afdruk van de duim. Even stilhouden, de patron kijkt mee.</p><button class="vz-duim" aria-label="Houd je duim hier"><svg viewBox="-50 -62 100 124"><clipPath id="${id}"><circle r="0" cy="4"/></clipPath><clipPath id="${id}v"><ellipse rx="37" ry="50"/></clipPath><ellipse class="vz-duim-vak" rx="41" ry="54"/><g clip-path="url(#${id})"><ellipse class="vz-duim-bloed" rx="38" ry="51"/><g class="vz-duim-lijn" clip-path="url(#${id}v)">${ring}</g></g></svg></button></div>`;
    const k = el.querySelector('.vz-duim'), c = el.querySelector('clipPath circle'); let f = 0, druk = false, klaar = false, laatst = 0, bons = 0;
    const eind = () => { if (klaar) return; klaar = true; druk = false; c.setAttribute('r', 70); k.classList.add('vz-af'); klank('duim', { i: 1 }); af(); };
    const stap = (t) => { if (klaar || !k.isConnected) return; const dt = Math.min(50, t - (laatst || t)); laatst = t; f = Math.max(0, f + (druk ? dt / 950 : -dt / 700)); if (druk && t - bons > 420) { bons = t; klank('duim'); } c.setAttribute('r', (f * 64).toFixed(1)); if (f >= 1) return eind(); if (druk || f > 0) requestAnimationFrame(stap); else laatst = 0; };
    const neer = (e) => { if (klaar || druk) return; e.preventDefault(); druk = true; laatst = 0; requestAnimationFrame(stap); }, op = () => { druk = false; };
    k.addEventListener('pointerdown', neer); for (const s of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup']) k.addEventListener(s, op); k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') neer(e); }); k.addEventListener('contextmenu', e => e.preventDefault());
    el._vul = eind;
  },
  hand(el, b, af) {
    el.innerHTML = `<div class="vz-teken"><small>Getekend, met alles wat daarbij hoort</small><svg class="vz-hand" viewBox="0 0 300 100" tabindex="0" role="img" aria-label="Zet hier je handtekening"></svg><div class="vz-lak"></div></div>
      <div class="vz-knoppen"><button class="sb-balk-knop" data-doe="wis" hidden>${ic('refresh-cw')} Opnieuw</button>${Q().hand ? `<button class="sb-balk-knop" data-doe="zelfde">${ic('feather')} Zoals altijd</button>` : ''}<button class="sb-balk-knop vz-bezegel" data-doe="zegel" disabled>${ic('award')} Bezegel</button></div>`;
    const svg = el.querySelector('svg'), knop = (s) => el.querySelector(`[data-doe="${s}"]`), vrij = () => { const is = lengte(pen.strepen) >= 40; knop('zegel').disabled = !is; knop('wis').hidden = !pen.strepen.length; };
    const pen = maakPen(svg, { kras: () => klank('kras'), na: vrij }), zetHand = (s) => { pen.strepen.splice(0, Infinity, ...s.map(x => [...x])); };
    knop('wis').addEventListener('click', () => { if (_bezig) return; pen.wis(); vrij(); });
    const zegelen = (eigen) => { if (_bezig || _klaar) return; pen.stop(); _hand = eigen ? pen.strepen.map(s => [...s]) : null; af(); _dien(el, pen.strepen); };
    knop('zegel').addEventListener('click', () => zegelen(true));
    /** De pen schrijft zelf: jouw eigen hand als die er al is, anders een krabbel bij je naam. */
    el._vul = async () => { const s = Q().hand || krabbel(naam()), nr = _nr; pen.stop(); zetHand(s); for (const x of el.querySelectorAll('.vz-knoppen button')) x.disabled = true; await _schrijf(svg.querySelector('path'), s); if (nr === _nr) zegelen(!!Q().hand); };
    knop('zelfde')?.addEventListener('click', () => { if (!_bezig) el._vul(); });
  },
};
/** Laat een handtekening zichzelf zetten. */
function _schrijf(pad, strepen, duur = 850) {
  if (rustig()) { pad.setAttribute('d', inkt(strepen)); return Promise.resolve(); }
  return new Promise(ok => { const t0 = performance.now(); let kras = 0, uit = false; const eind = () => { if (uit) return; uit = true; pad.setAttribute('d', inkt(strepen)); ok(); };
    const stap = (t) => { if (uit) return; const f = Math.min(1, (t - t0) / duur); pad.setAttribute('d', inkt(strepen, { deel: f })); if (t - kras > 95) { kras = t; klank('kras'); } if (f < 1) requestAnimationFrame(stap); else eind(); }; requestAnimationFrame(stap); setTimeout(eind, duur + 250); });
}

/** Vul alles in wat er nog staat. */
async function _voorMij() {
  if (_bezig || _klaar || _auto || !_C) return; _auto = true; const nr = _nr; $('vz-voor').hidden = true; if (_veld < 0) { document.querySelector('.vz-begin').hidden = true; _verder(); await wacht(280); if (nr !== _nr || !aan()) return; }
  for (;;) {
    const v = $('vz-lees').lastElementChild.lastElementChild, soort = _C.blokken[_veld].veld;
    if (!$('vz-lees').lastElementChild.classList.contains('vz-af')) v._vul?.(); if (soort === 'hand') return;
    await wacht(rustig() ? 30 : 230); if (nr !== _nr || !aan()) return; _verder(); await wacht(rustig() ? 30 : 280); if (nr !== _nr || !aan()) return;
  }
}

/** Het zegel erop, en dan pas gaat er iets de deur uit. */
async function _dien(el, strepen) {
  _bezig = true; $('vz-voor').hidden = true; const nr = _nr, a = _actie(), p = patron(), lak = el.querySelector('.vz-lak');
  const body = { klasse: 'warlock', actie: a.id, onderpand: _pand, hand: _hand, tekst: _vraag[a.id] || '', toch: true };
  if (a.doel === 'bondgenoot' || a.doel === 'vijand') body.doel = _wie; if (a.doel === 'vijand' && !_wie && !body.tekst.trim()) body.tekst = 'het doelwit'; if (a.dobbels) body.bedrag = _dobbels;
  lak.innerHTML = zegel(p); lak.classList.add('is-zegel'); await wacht(rustig() ? 0 : 230); klank('zegel'); const r = lak.getBoundingClientRect(); _ogen?.schrik(r.x + 40, r.y + 40);
  if (!rustig()) $('vz-rol').animate([{ transform: 'none' }, { transform: 'translateY(7px)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 280 });
  let u = null; try { _h.eigenKlik?.(); u = (await api.post(`/characters/${_h.id}/klassekracht`, body)).uitkomst; } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
  if (nr !== _nr) { _bezig = false; return; }
  if (!u) { _bezig = false; await _h.ververs(); if (aan() && nr === _nr) _nieuw(); return; }
  _klaar = true; _tel(); await wacht(rustig() ? 0 : 650); await _h.ververs();
  if (!aan() || nr !== _nr) { _bezig = false; window._showToast?.(`${ic('eye')} ${esc(a.label)}: ${esc(u.tekst)}`); return; }
  // Alles wat je tekende schiet nog één keer voorbij.
  _rol(0, 1000); await wacht(rustig() ? 0 : 1050); _bezig = false; if (!aan() || nr !== _nr) return;
  const w = $('vz-uitslag'), rest = _over(_actie(a.id) || a), nog = _gunsten().some(g => g.a.beschikbaar);
  w.innerHTML = `<div><small>Toegekend</small><h2>${esc(u.woord || a.label)}</h2>${u.getal != null && a.soort !== 'slots' ? `<strong>${u.getal}</strong>` : ''}${u.worpen?.length > 1 ? `<i>${u.worpen.join(' + ')}</i>` : ''}<p>${esc(u.tekst)}</p>
    ${_pand ? `<p class="vz-pand">Onderpand: ${esc(_pand[0].toLowerCase() + _pand.slice(1))}</p>` : ''}${nog ? `<button class="sb-balk-knop" data-vz="weer">${ic('scroll-text')} ${rest ? 'Nog een verzoek' : 'Een ander verzoek'}</button>` : ''}</div>`;
  // De stenen rollen over het papier; het getal komt pas als ze stilliggen.
  const zijden = +/d(\d+)/.exec(u.formule || '')?.[1];
  if (u.worpen?.length && zijden) { w.classList.add('is-rolt'); const b = $('vz-lees').getBoundingClientRect(), klaar = () => w.classList.remove('is-rolt'); setTimeout(klaar, 4500);
    if (!window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden, waarde })), bak: { left: b.left, top: b.top, width: b.width, height: b.height }, kleur: a.id === 'hurl' ? 'Psychic' : a.id === 'tentakel' ? 'Cold' : a.soort === 'genees' ? 'healing' : '', klaar })) klaar(); }
  $('vz-rol').classList.add('is-klaar'); w.classList.add('is-aan'); _zeg(stem(p.naam).slot);
  if (!rest) _keus = _gunsten().find(g => g.a.beschikbaar)?.id || a.id;
}

export function openen(h) {
  _h = h; if (!Q()) return; _bouw(); wek(); _geluid(); const p = patron(), l = _gunsten(), ov = $('vz-overlay');
  _keus = l.some(g => g.id === h.naar) ? h.naar : (l.find(g => g.a.beschikbaar) || l[0])?.id; if (!_keus) return;
  _vraag = {}; _wie = ''; ov.style.setProperty('--lak', p.lak); ov.style.setProperty('--gloed', p.gloed); ov.style.display = ''; ov.classList.remove('is-dicht');
  $('vz-patron').innerHTML = patronSvg(p, 'vz-oog'); _ogen?.stop(); _ogen = kijk($('vz-patron')); _nieuw();
  void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); klank('rol');
}
export function sluit() {
  const ov = $('vz-overlay'); if (!ov) return; ov.classList.add('is-dicht'); ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  if (!_bezig) { _nr++; _opruimen.splice(0).forEach(f => f()); }
  setTimeout(() => { if (!ov.classList.contains('sb-open')) { ov.style.display = 'none'; _ogen?.stop(); _ogen = null; } }, 420);
}
/** Er kwam een nieuwe stand binnen: alleen het bovenste stuk bijtekenen, nooit midden in het papier beginnen. */
export function bijgewerkt() {
  if (!aan() || _bezig || _klaar) return; if (!Q() || !_actie()) return sluit();
  if (!!_mis() === !!_C) return _nieuw(); if (document.activeElement?.id !== 'vz-vraag') _kopBij();
}

// ── Op tafel ─────────────────────────────────────────────────────────────────
/** Het tafelscherm: metershoog papier raast voorbij, en stopt bij de handtekening. */
export async function moment(d) {
  document.getElementById('kk-moment')?.remove(); const q = d.contract, p = patronVan(d.pad), el = document.createElement('div'), s = q.hand?.length ? q.hand : krabbel(d.naam), los = reeks(`${d.naam}${Date.now()}`);
  el.id = 'kk-moment'; el.className = 'kk-moment vz-moment'; el.style.setProperty('--lak', p.lak); el.style.setProperty('--gloed', p.gloed);
  const regels = Array.from({ length: 74 }, (_, i) => `<i style="width:${Math.round(i % 7 === 6 ? 30 + los() * 40 : 88 + los() * 12)}%"${i % 7 === 0 ? ' class="is-kop"' : ''}></i>`).join('');
  el.innerHTML = `<div class="pc-mist"><i></i><i></i><i></i></div><div class="vz-m-oog">${patronSvg(p, 'vz-m')}</div>
    <div class="vz-m-rol"><div class="pc-stok"></div><div class="vz-m-vel"><div class="vz-m-loop">${regels}<div class="vz-m-hand"><svg viewBox="0 0 300 100"><path class="gv-inkt"/></svg><span>${zegel(p)}</span></div></div></div><div class="pc-stok pc-stok--onder"></div></div>
    <div class="vz-m-tekst"><b>${esc(d.naam)}</b><i>${esc(d.woord || d.label)}</i>${d.getal != null && d.soort !== 'slots' ? `<strong>${d.getal}</strong>` : ''}<span>${esc(d.tekst)}</span>${q.onderpand ? `<em>Onderpand: ${esc(q.onderpand[0].toLowerCase() + q.onderpand.slice(1))}</em>` : ''}</div>`;
  document.body.append(el); const ogen = kijk(el.querySelector('.vz-m-oog')); void el.offsetWidth; el.classList.add('is-aan'); klank('rol');
  await wacht(rustig() ? 0 : 2300); if (!el.isConnected) return; await _schrijf(el.querySelector('.gv-inkt'), s, 1300); if (!el.isConnected) return;
  el.classList.add('is-zegel'); await wacht(rustig() ? 0 : 230); klank('zegel'); const r = el.getBoundingClientRect(); ogen.schrik(r.width / 2, r.height * .8); el.classList.add('is-tekst');
  await wacht(4600); el.classList.add('is-weg'); await wacht(600); ogen.stop(); el.remove();
}
/** Je handtekening, voor onder het pact. */
export const handtekening = (hand) => (hand?.length ? handSvg(hand, 'pc-hand-svg') : '');
/** De plek waar het papier nu op wacht, zodat een toets hem zelf kan invullen. */
export const stand = () => ({ contract: _C, veld: _veld, klaar: _klaar, bezig: _bezig, el: _el });
