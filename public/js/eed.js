// ════════════════════════════════════════════════════════════════════════════
//  DE EED: het raam van een Paladin, en wat hij ermee doet
// ════════════════════════════════════════════════════════════════════════════
// Vang het licht en breng het naar je wapen (Divine Smite), leg je hand op iemand
// (Lay on Hands), of wek de figuur in het glas (Channel Divinity).
//
// Vier lagen: `raam.js` is het glas, `licht.js` weet wat een gebaar is, `kapel.js`
// tekent en klinkt, en dit bestand is het scherm eromheen. Het tafelscherm gebruikt
// dezelfde kapel (`moment`) en doet het gebaar vanzelf.
import { api } from './api.js?v=334';
import { DING, EDEN, eedVan, schilder } from './raam.js?v=1';
import { klank, maakKapel } from './kapel.js?v=3';
import { isStil, wek, zetStil } from './werkbank-klank.js?v=6';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '', $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';
const WAPEN = { zwaard: 'Zwaard', hamer: 'Hamer', bijl: 'Bijl', speer: 'Speer', mace: 'Mace' };

// ── De tekens ────────────────────────────────────────────────────────────────
const l = (d) => `<path class="ob-lijn" d="${d}"/>`;
const TEKEN = {
  smite: '<path d="M20 3L23 9V23H17V9ZM12 23H28V26.5H12ZM18.4 26.5H21.6V34H18.4Z"/>' + l('M8 8L11 12M32 8L29 12M6 17H10M34 17H30'),
  handen: '<path d="M6 19H34Q33 28 24 29.5L27 35H13L16 29.5Q7 28 6 19Z"/><path d="M20 4Q26 10 20 16Q14 10 20 4Z"/>',
  sense: '<path d="M4 20Q20 4 36 20Q20 36 4 20ZM20 13.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13Z" fill-rule="evenodd"/><circle cx="20" cy="20" r="3"/>',
  abjure: '<path d="M20 4L34 9V20Q34 31 20 37Q6 31 6 20V9ZM18 12V22H22V12ZM18 25V29H22V25Z" fill-rule="evenodd"/>',
  sacred: '<path d="M20 4L22.5 9V24H17.5V9ZM13 24H27V27H13ZM18.5 27H21.5V34H18.5Z"/>' + l('M20 1.5V1M9 9L6 7M31 9L34 7M9 17H5M31 17H35'),
  athlete: '<path d="M8 33C5 22 9 12 17 7L18 11C12 16 10 23 12 32ZM32 33C35 22 31 12 23 7L22 11C28 16 30 23 28 32Z"/><path d="M20 14L22 19 27 19.4 23 22.6 24.4 28 20 25 15.6 28 17 22.6 13 19.4 18 19Z"/>',
  inspiring: '<path d="M18 18H22L21 35H19Z"/><path d="M20 3Q29 11 25 17H15Q11 11 20 3Z"/>' + l('M7 14L10 15M33 14L30 15'),
  wrath: '<path d="M18.6 36Q20 24 18 14L21.4 14Q22 26 21.4 36Z"/><path d="M19 20Q8 20 6 9Q16 8 19 20ZM21 16Q22 6 33 5Q33 16 21 16ZM21 28Q24 20 33 21Q31 29 21 28Z"/>',
  vow: '<circle class="ob-lijn" cx="20" cy="20" r="11"/><circle cx="20" cy="20" r="3.4"/>' + l('M20 3V12M20 28V37M3 20H12M28 20H37'),
  aura: '<circle cx="20" cy="20" r="4.4"/><circle class="ob-lijn" cx="20" cy="20" r="10"/><circle class="ob-lijn" cx="20" cy="20" r="16" stroke-dasharray="4 4"/>',
  eed: '<path fill-rule="evenodd" d="M7 37V18Q7 8 20 2Q33 8 33 18V37ZM10.6 33.6H18.4V25H10.6ZM21.6 33.6H29.4V25H21.6ZM10.6 21.8H18.4V8Q10.6 12 10.6 19ZM21.6 21.8H29.4V19Q29.4 12 21.6 8Z"/>',
};
export const teken = (id) => `<svg class="ob-teken" viewBox="0 0 40 40" aria-hidden="true">${TEKEN[id] || TEKEN.eed}</svg>`;

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _veld = null, _op = 'smite', _bezig = false, _oefen = false, _slot = null, _fiend = false, _doel = '', _wie = -1, _bedrag = 0, _weg = [];
const klasse = () => _h?.kracht()?.klassen.find(k => k.eed), stand = () => klasse()?.eed, raam = () => stand().raam || eedVan(stand().sub);
const bron = (k) => klasse()?.bronnen.find(b => b.key === k) || { over: 0, max: 0 }, actieVan = (id) => klasse()?.acties.find(a => a.id === id);
const slots = () => Object.entries(_h.kracht().slots || {}).map(([n, v]) => ({ niv: +n, over: v.max - v.used, max: v.max })).filter(s => s.max > 0);
/** Waarmee je kunt smiten: eerst de gratis, dan elk level waar nog een slot van over is. */
const smites = () => [...(bron('smite').over ? [{ niv: 0, n: 2 }] : []), ...slots().filter(s => s.over > 0).map(s => ({ niv: s.niv, n: s.niv + 1, over: s.over }))];
const lijst = () => [{ id: 'smite', naam: 'Divine Smite' }, { id: 'handen', naam: 'Lay on Hands' }, ...klasse().acties.filter(a => a.eed && a.bron === 'channel').map(a => ({ id: a.id, naam: a.label })), ...(stand().aura ? [{ id: 'aura', naam: 'Aura of Protection' }] : [])];
const soort = (id) => (['smite', 'handen', 'aura'].includes(id) ? id : 'kracht');
const kost = () => _bedrag + _weg.length * stand().prijs, vijanden = () => _h.kracht().vijanden || [];
/** Waarom het nu niets kan opleveren. Leeg: het kan. */
function _waarom() {
  if (_op === 'smite') return smites().length ? '' : 'Je hebt geen spell slot over';
  if (_op === 'handen') return bron('handen').over ? '' : 'Je schaal is leeg tot je volgende Long Rest';
  if (_op === 'aura') return ''; const a = actieVan(_op); return a?.beschikbaar ? '' : a?.waarom || 'Dat kan nu niet';
}

function _bouw() {
  if ($('ed-overlay')) return;
  const el = document.createElement('div'); el.id = 'ed-overlay'; el.className = 'sb-overlay ob-overlay ed-overlay';
  el.innerHTML = `
    <div class="sb-balk"><button class="sb-balk-knop" id="ed-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="ed-geluid"></button>${window._helpBtn?.('eed') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="ed-dicht" title="Sluit de eed" aria-label="Sluit de eed">${ic('x')}</button></span></div>
    <div class="ob-kom">
      <div class="ob-beeld" id="ed-beeld"><canvas id="ed-doek" role="img"></canvas><p class="ob-zeg" id="ed-zeg"></p><div class="ob-uitslag" id="ed-uitslag" aria-live="polite"></div></div>
      <div class="ob-zij" id="ed-zij"></div>
      <div class="ob-rij" id="ed-rij"></div>
      <div class="pc-beheer ob-beheer" id="ed-beheer"><div class="pc-beheer-kop"><h2>Je eed</h2>
        <button class="sb-inhoud-dicht" id="ed-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div><div class="pc-lijst" id="ed-lijst"></div></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('ed-dicht', sluit); op('ed-beheer-knop', () => _beheer(!_open())); op('ed-beheer-dicht', () => _beheer(false));
  op('ed-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('ruit', { i: 3 }); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-ed]'); if (!k || _bezig) return; const w = k.dataset.w;
    ({ kies: () => _kies(w), auto: _auto, meteen: () => _gelukt('meteen'), oefen: () => { _oefen = !_oefen; _tekenZij(); }, slot: () => { _slot = +w; _klaarzetten(); _tekenZij(); },
      fiend: () => { _fiend = !_fiend; _klaarzetten(); _tekenZij(); }, doel: () => { _doel = _doel === w ? '' : w; _tekenZij(); },
      wie: () => { _wie = +w; _grens(); _klaarzetten(); _tekenZij(); }, min: () => _zetBedrag(_bedrag - 1), plus: () => _zetBedrag(_bedrag + 1), alles: () => _zetBedrag(999),
      weg: () => { _weg = _weg.includes(w) ? _weg.filter(x => x !== w) : [..._weg, w]; _grens(); _tekenZij(); }, geef: _geef,
      raam: () => _bewaar({ raam: w }), wapen: () => _bewaar({ wapen: w }) })[k.dataset.ed]?.();
  });
  el.addEventListener('change', (e) => { if (e.target.id === 'ed-woorden') _bewaar({ woorden: e.target.value }); if (e.target.id === 'ed-op-wie') _doel = e.target.value.trim(); });
  const d = $('ed-doek'); _veld = maakKapel(d, { klaar: _gelukt, tel: () => { const b = $('ed-bedrag'); if (b) b.textContent = _veld.gebaar.s.n; } });
  d.addEventListener('pointerdown', (e) => { if (e.button || _bezig) return; e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch { /* geen echte vinger */ } _leeg(); _veld.neer(e); });
  d.addEventListener('pointermove', (e) => { const r = e.getCoalescedEvents?.() || []; for (const x of r.length ? r : [e]) _veld.trek(x); });
  for (const s of ['pointerup', 'pointercancel']) d.addEventListener(s, () => { const g = _veld.gebaar, wie = _op === 'handen' && g?.s.vast ? g.s.wie : -1; _veld.los(); if (wie >= 0 && !g.s.klaar) { _wie = wie; _grens(); _tekenZij(); } });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return; if (_open()) _beheer(false); else sluit(); });
}
const _open = () => $('ed-beheer').classList.contains('is-open');
function _tekenGeluid() { const k = $('ed-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _leeg = () => { const u = $('ed-uitslag'); u.innerHTML = ''; u.className = 'ob-uitslag'; };

// Lay on Hands stopt vanzelf bij wat iemand mist, en bij wat er in de schaal zit.
const _ruimte = (i) => { const p = stand().leden[i], over = bron('handen').over - _weg.length * stand().prijs; return Math.max(0, p?.mist == null ? over : Math.min(over, p.mist)); };
function _grens() { while (_weg.length && _weg.length * stand().prijs > bron('handen').over) _weg.pop(); _bedrag = Math.max(0, Math.min(_bedrag, _ruimte(_wie))); }
const _zetBedrag = (n) => { _bedrag = Math.max(0, n); _grens(); _tekenZij(); };

/** Legt het gekozen gebaar klaar in de kapel. */
function _klaarzetten() {
  const b = stand(); if (!b) return; const s = slots(), t = s.reduce((n, x) => n + x.max, 0), deel = (k) => (bron(k).max ? bron(k).over / bron(k).max : 0);
  if (!smites().some(x => x.niv === _slot)) _slot = smites()[0]?.niv ?? 1;
  _veld.eed(raam(), { level: klasse().level, wapen: b.wapen, woorden: b.woorden }); _veld.aura(b.aura); _veld.mensen(b.leden, (p) => (_h.beeld || api.thumbUrl)(p.thumb));
  _veld.voorraad([{ id: 'handen', vol: deel('handen') }, { id: 'smite', vol: t ? s.reduce((n, x) => n + x.over, 0) / t : 0 }, ...(bron('channel').max ? [{ id: 'kracht', vol: deel('channel') }] : [])]);
  const id = soort(_op); _veld.zet(id, id === 'smite' ? { n: (_slot || 1) + 1 + (_fiend ? 1 : 0) } : id === 'handen' ? { max: _ruimte, tot: bron('handen').max, wie: _wie } : {});
}
function _teken() {
  const l2 = lijst(); if (!l2.some(x => x.id === _op)) { _op = l2[0].id; _klaarzetten(); }
  _tekenZij(); const rij = $('ed-rij'), x = rij.scrollLeft;
  rij.innerHTML = l2.map(y => `<button class="ob-keus${y.id === _op ? ' is-op' : ''}" data-ed="kies" data-w="${esc(y.id)}" aria-pressed="${y.id === _op}">${teken(y.id)}<span>${esc(y.naam)}</span></button>`).join(''); rij.scrollLeft = x;
  const nu = rij.querySelector('.is-op'); if (nu) { const a = nu.getBoundingClientRect(), b = rij.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) rij.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
}
const ZEG = { smite: 'Trek de zon door elke ruit naar je wapen', handen: 'Leg je vinger op iemand en houd vast', kracht: 'Strijk van zijn voeten omhoog', aura: '' };
const _knop = (id, w, naam, sub, aan) => `<button data-ed="${id}" data-w="${esc(w)}" aria-pressed="${aan}"><b>${esc(naam)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`;
const _oefenKnop = () => `<button class="ob-knop ob-knop--licht" data-ed="oefen" aria-pressed="${_oefen}">${ic(_oefen ? 'check' : 'feather')} Oefenen</button>`;
function _opWie(kop) {
  const v = vijanden(); if (v.length) return `<div class="ob-slots ed-doelen" role="group" aria-label="${kop}">${v.map(x => _knop('doel', x.id, x.naam, '', _doel === x.id)).join('')}</div>`;
  return _op === 'smite' ? '' : `<label class="ob-spreuk"><span>${kop}</span><input id="ed-op-wie" value="${esc(_doel)}" placeholder="${kop}" autocomplete="off"></label>`;
}
function _tekenZij() {
  const b = stand(); if (!b) return; const zij = $('ed-zij'), y = zij.scrollTop, niet = _waarom(), a = actieVan(_op), zeg = $('ed-zeg'); zeg.textContent = niet && _op === 'handen' ? '' : ZEG[soort(_op)]; $('ed-doek').setAttribute('aria-label', `${EDEN[raam()].naam}. ${zeg.textContent}`);
  let kop = '', mid = '', knop = '', tekst = b.teksten[_op] || [];
  if (_op === 'smite') {
    const n = (_slot || 1) + 1 + (_fiend ? 1 : 0); kop = `<h1>Divine Smite</h1>${niet ? '' : `<p class="ob-feiten">${n}d8 Radiant damage</p>`}`;
    mid = `<div class="ob-slots" role="group" aria-label="Welk spell slot">${smites().map(s => _knop('slot', s.niv, s.niv ? `Level ${s.niv}` : 'Zonder slot', s.niv ? `nog ${s.over}` : 'eens per Long Rest', s.niv === _slot)).join('')}</div>${niet ? '' : `<div class="ob-knoppen ed-eerst"><button class="ob-knop" data-ed="meteen">${ic('zap')} Meteen toeslaan</button>${_oefenKnop()}</div>`}
      <button class="ed-vink" data-ed="fiend" aria-pressed="${_fiend}">${ic(_fiend ? 'check' : 'plus')} Fiend of Undead, +1d8</button>${_opWie('Op wie')}`;
  } else if (_op === 'handen') {
    const p = b.leden[_wie], h = bron('handen'); kop = `<h1>Lay on Hands</h1><p class="ob-feiten">${h.over} van ${h.max} HP in je schaal</p>`;
    mid = `<div class="ob-slots ed-doelen" role="group" aria-label="Voor wie">${b.leden.map((x, i) => _knop('wie', i, x.id === _h.id ? 'Jijzelf' : x.naam, x.mist === 0 ? 'volle HP' : x.mist ? `mist ${x.mist}` : '', i === _wie)).join('')}</div>
      ${p && h.over ? `<div class="ed-bedrag"><button data-ed="min" aria-label="Minder">${ic('minus')}</button><b id="ed-bedrag">${_bedrag}</b><button data-ed="plus" aria-label="Meer">${ic('plus')}</button><span>HP</span><button class="ed-alles" data-ed="alles">Alles</button></div>
      <div class="ed-weg" role="group" aria-label="Neem weg">${b.condities.map(x => `<button class="ed-vink" data-ed="weg" data-w="${x}" aria-pressed="${_weg.includes(x)}">${ic(_weg.includes(x) ? 'check' : 'plus')} ${x}, ${b.prijs} HP</button>`).join('')}</div>` : ''}`;
    knop = p && h.over ? `<button class="ob-knop" data-ed="geef" ${kost() ? '' : 'disabled'}>${ic('heart')} Geef${kost() ? ` (kost ${kost()} HP)` : ''}</button>` : '';
  } else if (_op === 'aura') {
    kop = `<h1>Aura of Protection</h1><p class="ob-feiten">+${b.aura.bonus} op saving throws, ${b.aura.feet} feet om je heen</p>`;
    mid = [b.aura.moed ? 'Aura of Courage' : '', b.zeven].filter(Boolean).map(x => `<p class="ob-gevolg"><b>${esc(x)}</b></p>`).join('');
  } else {
    const c = bron('channel'); kop = `<h1>${esc(a.label)}</h1><p class="ob-feiten">Channel Divinity, nog ${c.over} van ${c.max}</p>`;
    mid = `${(a.effecten || []).length ? `<ul class="ed-effecten">${a.effecten.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${a.formule ? `<p class="ob-gevolg"><b>${esc(a.formule)} Temporary HP</b></p>` : ''}${a.regel ? `<p class="ob-gevolg">${esc(a.regel)}</p>` : ''}${a.doel === 'vijand' ? _opWie('Op wie') : ''}${a.doel === 'bondgenoot' ? `<div class="ob-slots ed-doelen" role="group" aria-label="Voor wie">${b.leden.map((x, i) => _knop('wie', i, x.id === _h.id ? 'Jijzelf' : x.naam, '', i === _wie)).join('')}</div>` : ''}`;
    if (!tekst.length) mid += `<p class="ed-elders"><a href="${esc(window.app?.bronLink?.(a.label, 'Paladin') || '#')}" target="_blank" rel="noopener">${ic('arrow-up-right')} Lees de regeltekst elders</a></p>`;
  }
  if (soort(_op) === 'kracht') knop = `<button class="ob-knop" data-ed="auto">${ic('play')} Doe het voor me</button>${niet ? '' : _oefenKnop()}`;
  zij.innerHTML = `${kop}${mid}${niet ? `<p class="ob-niet">${esc(niet)}.${_op === 'handen' ? '' : ' Oefenen mag altijd.'}</p>` : ''}${knop ? `<div class="ob-knoppen">${knop}</div>` : ''}
    ${tekst.length ? `<div class="ob-tekst">${tekst.map(r => `<p>${esc(r)}</p>`).join('')}</div>${SRD}` : ''}`;
  zij.scrollTop = y; if (tekst.length) window.glossary?.applyDom?.(zij.querySelector('.ob-tekst'));
}
function _kies(id) { if (_open()) _beheer(false); _op = id; _doel = ''; _bedrag = 0; _weg = []; _leeg(); _klaarzetten(); klank('ruit', { i: lijst().findIndex(x => x.id === id) }); _teken(); $('ed-zij').scrollTop = 0; }
function _auto() { if (_veld.gebaar?.auto) return; _leeg(); _klaarzetten(); _veld.speel(rustig() ? 500 : undefined); }

async function _stuur(body) {
  _h.eigenKlik?.(); const r = await api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'paladin', ...body }).catch(e => { window._showToast?.(e?.message || 'Dat lukte niet'); return null; });
  if (r) await _h.ververs(); return r?.uitkomst || null;
}
// Het gebaar lukte (of je sloeg meteen toe). Nu pas gaat er iets de deur uit.
async function _gelukt(id, s) {
  if (_bezig) return;
  if (id === 'handen') { _wie = s.wie; _bedrag = s.n; _grens(); await _veld.af(); if (_op === 'handen' && _veld.gebaar?.s === s) { _klaarzetten(); _tekenZij(); } return; }
  const meteen = id === 'meteen', geef = (meteen || !_oefen) && !_waarom(), a = actieVan(_op); let u = null;
  if (geef && a?.doel === 'vijand' && !_doel) { window._showToast?.('Kies eerst op wie'); if (!meteen) await _veld.af(); _klaarzetten(); return; }
  _bezig = true; $('ed-overlay').classList.add('is-bezig');
  try {
    if (geef) {
      const inGevecht = vijanden().some(v => v.id === _doel), doel = a?.doel === 'bondgenoot' ? stand().leden[_wie]?.id || _h.id : inGevecht ? _doel : undefined;
      const body = _op === 'smite' ? { actie: _slot ? 'smite' : 'smite-gratis', slot: _slot || undefined, fiend: _fiend, doel } : { actie: _op, doel, tekst: a?.doel === 'vijand' && !inGevecht ? _doel : undefined };
      if (meteen) klank('smite');
      [u] = await Promise.all([_stuur(body), meteen ? 0 : wacht(rustig() ? 0 : 650)]); if (u) await _uitslag(u);
    } else { await _veld.af(); $('ed-uitslag').className = 'ob-uitslag is-aan is-zacht'; $('ed-uitslag').innerHTML = '<span>Gelukt. Dit was oefenen</span>'; }
    if (!meteen) await _veld.af();
  } finally { _bezig = false; $('ed-overlay').classList.remove('is-bezig'); if (stand()) { _klaarzetten(); _teken(); } }
}
async function _geef() {
  if (_bezig || !kost()) return; const p = stand().leden[_wie]; _bezig = true; $('ed-overlay').classList.add('is-bezig');
  try { const u = await _stuur({ actie: 'handen', doel: p.id, bedrag: _bedrag, condities: _weg, toch: true }); if (u) { klank('geef'); _bedrag = 0; _weg = []; await _uitslag(u); } }
  finally { _bezig = false; $('ed-overlay').classList.remove('is-bezig'); if (stand()) { _klaarzetten(); _teken(); } }
}
/** De d8's rollen over het altaar; pas als ze liggen staat de uitslag er. */
function _uitslag(u) {
  const el = $('ed-uitslag'), b = $('ed-beeld').getBoundingClientRect();
  return new Promise(ok => {
    const toon = () => { el.className = 'ob-uitslag'; el.innerHTML = `<b>${esc(u.eed?.id === 'smite' ? 'Divine Smite' : actieVan(_op)?.label || '')}</b>${u.getal != null ? `<em>${u.getal}</em>` : ''}<span>${esc(u.tekst === actieVan(_op)?.label ? '' : u.tekst)}</span>`; void el.offsetWidth; el.classList.add('is-aan'); ok(); };
    if (_op !== 'smite' || !u.worpen?.length || !window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden: 8, waarde })), soort: 'Radiant', bak: { left: b.left, top: b.top + b.height * .12, width: b.width, height: b.height * .66 }, klaar: toon })) toon();
  });
}

// ── Beheer: je raam, je wapen en je woorden ──────────────────────────────────
function _beheer(aan) { if (aan === _open() || _bezig) return; $('ed-beheer').classList.toggle('is-open', aan); $('ed-beheer-knop').classList.toggle('active', aan); if (aan) _tekenLijst(); else { _klaarzetten(); _teken(); } }
const _ding = (id) => `<svg viewBox="-16 -46 32 60" aria-hidden="true">${DING[id].map(([d, k]) => `<path d="${d}" fill="${k}" stroke="#2a1a08" stroke-width=".9"/>`).join('')}</svg>`;
function _tekenLijst() {
  const b = stand(); if (!b) return; const eigen = eedVan(b.sub), y = $('ed-lijst').scrollTop;
  $('ed-lijst').innerHTML = `<h3 class="ed-kop">Je woorden</h3><input id="ed-woorden" class="ed-woorden" maxlength="70" value="${esc(b.woorden)}" placeholder="Wat staat er in het altaar gebeiteld?" aria-label="Je woorden">
    <h3 class="ed-kop">Op het altaar</h3><div class="ed-keuzes">${b.wapens.map(w => `<button class="ed-keuze" data-ed="wapen" data-w="${w}" aria-pressed="${w === b.wapen}">${_ding(w)}<b>${WAPEN[w]}</b></button>`).join('')}</div>
    <h3 class="ed-kop">Je raam</h3><div class="ed-keuzes ed-keuzes--raam">${b.ramen.map(r => { const mij = r === eigen, aan = b.raam ? b.raam === r : mij; return `<button class="ed-keuze" data-ed="raam" data-w="${mij ? '' : r}" aria-pressed="${aan}"><canvas width="156" height="236" data-raam="${r}"></canvas><b>${esc(EDEN[r].naam.replace(/^Oath of (the )?/, ''))}</b></button>`; }).join('')}</div>`;
  for (const k of $('ed-lijst').querySelectorAll('canvas')) { const c = k.getContext('2d'); c.setTransform(1.54, 0, 0, 1.54, 78, 2); schilder(c, k.dataset.raam, { level: klasse().level }); }
  $('ed-lijst').scrollTop = y;
}
async function _bewaar(body) { try { await api.put(`/characters/${_h.id}/klassekracht/eed`, body); await _h.ververs(); klank('ruit', { i: 2 }); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } if (_open()) _tekenLijst(); }

// ── Op het tafelscherm ───────────────────────────────────────────────────────
/** Dezelfde kapel, schermvullend, die het gebaar zelf doet. */
export async function moment(d) {
  $('kk-moment')?.remove(); const q = d.eed, el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment ob-moment ed-moment';
  const uit = d.tekst === d.woord ? '' : d.tekst, wat = d.doelNaam && !String(uit).includes(d.doelNaam) ? [d.doelNaam, uit].filter(Boolean).join(' · ') : uit;
  el.innerHTML = `<canvas></canvas><div class="ob-moment-tekst"><b>${esc(d.woord)}</b>${d.getal != null ? `<em>${d.getal}</em>` : ''}<span>${[d.naam, wat].filter(Boolean).map(esc).join(' · ')}</span></div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan'); let raak = () => {}; const gelukt = new Promise(ok => { raak = ok; });
  const id = q.id === 'smite' ? 'smite' : q.id === 'handen' ? 'handen' : 'kracht', veld = maakKapel(el.querySelector('canvas'), { klaar: () => raak(), wijs: false }), n = Math.max(1, d.getal || 5);
  veld.eed(q.raam || eedVan(q.sub), { level: q.level, wapen: q.wapen, woorden: q.woorden }); veld.mensen(q.doel ? [q.doel] : [], (p) => (d.beeld || api.thumbUrl)(p.thumb));
  veld.voorraad([{ id: 'handen', vol: 1 }, { id: 'smite', vol: 1 }, { id: 'kracht', vol: 1 }]); veld.zet(id, { n: q.n || 2, max: n, tot: n * 3, wil: n, wie: 0 }); veld.start();
  await wacht(rustig() ? 0 : 1100); veld.speel(rustig() ? 500 : undefined); await Promise.race([gelukt, wacht(7000)]); if (id === 'handen') klank('geef'); await wacht(rustig() ? 0 : 500); el.classList.add('is-vol');
  await wacht(d.getal != null ? 4600 : 3600); el.classList.add('is-weg'); await wacht(900); veld.stop(); el.remove();
}

export function openen(h) {
  _h = h; if (!stand()) return;
  _bouw(); wek(); _tekenGeluid(); _oefen = false; _fiend = false; _doel = ''; _bedrag = 0; _weg = []; _wie = -1; _slot = smites()[0]?.niv ?? 1; _leeg(); $('ed-beheer').classList.remove('is-open'); $('ed-beheer-knop').classList.remove('active');
  _op = lijst().some(x => x.id === h.naar) ? h.naar : 'smite'; const ov = $('ed-overlay'); ov.style.display = ''; _klaarzetten(); _veld.welkom(); _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _veld.start(); klank('pak');
}
export function sluit() {
  const ov = $('ed-overlay'); if (!ov) return;
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); setTimeout(() => { if (!ov.classList.contains('sb-open')) { _veld.stop(); ov.style.display = 'none'; } }, 520);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in een gebaar. */
export function bijgewerkt() {
  const ov = $('ed-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return; if (!stand()) return sluit();
  if (_open()) { if (document.activeElement?.id !== 'ed-woorden') _tekenLijst(); } else if (!_veld.bezig) { _grens(); _klaarzetten(); if (document.activeElement?.id !== 'ed-op-wie') _teken(); }
}
