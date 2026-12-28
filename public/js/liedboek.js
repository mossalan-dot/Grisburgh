// ════════════════════════════════════════════════════════════════════════════
//  HET LIEDBOEK: Bardic Inspiration spelen
// ════════════════════════════════════════════════════════════════════════════
// Je kiest voor wie je speelt, zijn lied ligt op de lessenaar, en je speelt het
// op je instrument. De volgende noot licht op. Is het lied uit, dan krijgt hij
// zijn die: pas dan gaat er iets naar de server, dus halverwege stoppen kost
// niets. Kies je niemand, dan speel je gewoon wat je wilt.
//
// De noten komen van de server (lib/liedboek.js), zodat het tafelscherm hetzelfde
// lied speelt. Tekening, klank en notenbalk staan in instrument.js.
import { college, decor, patroonPad, stijl, vormSvg } from './subklasse.js?v=1';
import { api } from './api.js?v=334';
import { akkoord, balk, graad, INSTRUMENT, instrumentSvg, noot, raakpunt, tril } from './instrument.js?v=5';
import { isStil, speel, wek, zetStil } from './werkbank-klank.js?v=8';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const MAJEUR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
// Drie rijen op het toetsenbord zijn de drie plekken op een snaar.
const TOETS = ['Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8', 'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI', 'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK'].map(r => r.split(' '));

let _h = null, _wie = '', _n = 0;                 // wat klassekracht.js meegeeft; voor wie je speelt; hoeveelste noot
let _bezig = false, _nogEens = null, _auto = null, _schrijf = null; // `_schrijf`: de noten van een lied dat je zelf aan het schrijven bent

const bard = () => _h?.kracht()?.klassen.find(k => k.liedboek), boek = () => bard()?.liedboek;
const uses = () => bard()?.bronnen.find(b => b.key === 'inspiratie') || { over: 0, max: 0 };
const lied = () => boek()?.liederen.find(l => l.id === _wie), voornaam = (l) => String(l?.naam || '').trim().split(/\s+/)[0];
const mag = () => { const l = lied(); return l && !l.heeft && uses().over > 0; };
/** Het gordijn van een college op `el`. Zonder college blijft het gewoon paars. */
function kleed(el, c) { el.classList.toggle('lb-kleed', !!c); if (c) { c.doek.forEach((k, i) => el.style.setProperty(`--lb-doek${i}`, k)); el.style.setProperty('--lb-licht', c.licht); } }
/** Het watermerk in het papier: het patroon van je dobbelsteen. */
const merk = (sub) => { const s = stijl('bard', sub); return s ? `<svg class="lb-merk" viewBox="-110 -110 220 220" aria-hidden="true" style="color:${s.kleur}">${patroonPad(s.patroon, s.sleutel)}</svg>` : ''; };
export const portret = (p, klas = '') => `<span class="lb-portret ${klas}"><i>${esc((p?.naam || '?').trim().charAt(0).toUpperCase())}</i>${p ? `<img src="${api.thumbUrl(p.thumb)}" alt="" onerror="this.remove()"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}>` : ''}</span>`;
const _klink = (soort, ladder, trede, vol = 1) => { const n = noot(soort, ladder, trede); speel((c, u) => n.klink(c, u, { f: n.f, vol })); };

function _bouw() {
  if ($('lb-overlay')) return;
  const el = document.createElement('div');
  el.id = 'lb-overlay'; el.className = 'sb-overlay lb-overlay';
  el.innerHTML = `
    <div class="sb-balk">
      <button class="sb-balk-knop" id="lb-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="lb-geluid"></button>${window._helpBtn?.('liedboek') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="lb-dicht" title="Sluit het liedboek" aria-label="Sluit het liedboek">${ic('x')}</button></span>
    </div>
    <div class="lb-podium" id="lb-podium">
      <div id="lb-decor"></div>
      <div class="lb-publiek" id="lb-publiek" role="group" aria-label="Voor wie speel je?"></div>
      <div class="lb-blad" id="lb-blad"></div>
      <div class="lb-instrument" id="lb-instrument"></div>
      <div class="lb-regel" id="lb-regel" aria-live="polite"></div>
      <div class="pc-beheer lb-beheer" id="lb-beheer">
        <div class="pc-beheer-kop"><h2>Muziek</h2><button class="sb-inhoud-dicht" id="lb-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div>
        <div class="pc-lijst" id="lb-lijst"></div>
      </div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('lb-dicht', sluit); op('lb-beheer-knop', () => _beheer(!_open())); op('lb-beheer-dicht', () => _beheer(false));
  op('lb-geluid', () => { zetStil(!isStil()); _tekenGeluid(); _klink(boek().instrument, MAJEUR, 4); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-lb]'); if (!k) return;
    const w = k.dataset.w;
    ({ wie: () => _kies(w), auto: () => (_auto ? _stopAuto() : _speelVoor()), slot: () => _slot(w), instrument: () => _bewaar({ instrument: w }, () => _klink(w, MAJEUR, 0)),
      ander: () => _bewaar({ lied: { doel: w, nr: (boek().liederen.find(l => l.id === w)?.nr || 0) + 1 } }, () => _hoor(w)), terug: () => _bewaar({ lied: { doel: w, terug: true } }, () => _hoor(w)), hoor: () => _hoor(w),
      schrijf: () => _begin(w), opnieuw: () => { _schrijf = []; _tekenBlad(); _tekenRegel(); }, klaar: () => _klaar(), stop: () => { _schrijf = null; _teken(); } })[k.dataset.lb]?.();
  });
  $('lb-lijst').addEventListener('change', (e) => { const s = e.target.closest('[data-sfeer]'); if (s) _bewaar({ lied: { doel: s.dataset.sfeer, sfeer: s.value } }, () => _hoor(s.dataset.sfeer)); });
  // Tikken, of met je vinger over de snaren strijken.
  const vlak = $('lb-instrument'); let onder = '';
  const waar = (e) => { const r = vlak.querySelector('svg')?.getBoundingClientRect(); if (!r?.width) return null; const s = Math.min(r.width / 400, r.height / 256), x = (e.clientX - r.left - (r.width - 400 * s) / 2) / s, y = (e.clientY - r.top - (r.height - 256 * s) / 2) / s; return raakpunt(vlak.dataset.soort, x, y); };
  const raak = (e) => { const w = waar(e), hier = w ? `${w.i}/${w.p}` : ''; if (hier !== onder) { onder = hier; if (w) _raak(w.i, w.p); } };
  vlak.addEventListener('pointerdown', (e) => { e.preventDefault(); if (_nogEens) { _nogEens = null; return; } onder = ''; try { vlak.setPointerCapture(e.pointerId); } catch { /* een muis zonder knop */ } _stopAuto(); raak(e); });
  vlak.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') raak(e); });
  $('lb-blad').addEventListener('click', () => { _nogEens = null; });
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return;
    if (e.key === 'Escape') { if (_open()) _beheer(false); else if (_schrijf) { _schrijf = null; _teken(); } else sluit(); }
    else if (!_open() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { const p = TOETS.findIndex(r => r.includes(e.code)); if (p >= 0) { if (_nogEens) { _nogEens = null; return; } _stopAuto(); _raak(TOETS[p].indexOf(e.code), p); } }
  });
}
const _open = () => $('lb-beheer').classList.contains('is-open');
function _tekenGeluid() {
  const k = $('lb-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit';
  k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t);
}

// ── Het podium ───────────────────────────────────────────────────────────────
function _teken() {
  const b = boek(); if (!b) return;
  if (_wie && !lied()) _wie = '';
  const sub = bard().pad || '', po = $('lb-podium'); if (po.dataset.sub !== sub) { po.dataset.sub = sub; kleed(po, college(sub)); $('lb-decor').innerHTML = decor(college(sub)); }
  $('lb-publiek').innerHTML = b.liederen.map(l => `<button class="lb-lid${l.id === _wie ? ' is-op' : ''}" data-lb="wie" data-w="${esc(l.id)}" aria-pressed="${l.id === _wie}">${portret(l)}${l.heeft ? `<b class="lb-die" title="Heeft Bardic Inspiration">${l.heeft}</b>` : ''}<span>${esc(voornaam(l))}</span></button>`).join('') || '<p class="lb-stil">Nog niemand om voor te spelen.</p>';
  const v = $('lb-instrument'); if (v.dataset.soort !== b.instrument) { v.dataset.soort = b.instrument; v.innerHTML = instrumentSvg(b.instrument); }
  v.setAttribute('aria-label', INSTRUMENT[b.instrument].naam);
  _tekenBlad(); _tekenRegel();
}
function _tekenBlad() {
  const l = lied(), el = $('lb-blad');
  el.innerHTML = _schrijf ? `<h2>Een lied voor ${esc(voornaam(l))}</h2>${balk(_schrijf, { leeg: _schrijf.length ? '' : 'Speel je eerste noot' })}`
    : l ? `<h2>${esc(l.titel)}</h2>${balk(l.noten)}` : `<h2>Vrij spel</h2>${balk([], { leeg: 'Voor wie speel je?' })}`;
  el.insertAdjacentHTML('afterbegin', merk(bard().pad)); _stand();
}
/** Welke noten er al klonken, waar de volgende ligt, en vast een schim van die erna. */
function _stand() {
  const l = lied(); $('lb-blad').querySelectorAll('.lb-noot').forEach((g, i) => { g.classList.toggle('is-gespeeld', !!_schrijf || i < _n); g.classList.toggle('is-nu', !_schrijf && i === _n); });
  const op = (g, n) => !_schrijf && !_bezig && !!l && !!n && +g.dataset.i === n[0] && +g.dataset.p === n[2];
  $('lb-instrument').querySelectorAll('.in-plek').forEach(g => { g.classList.toggle('is-nu', op(g, l?.noten[_n])); g.classList.toggle('is-straks', op(g, l?.noten[_n + 1])); });
}
function _tekenRegel() {
  const l = lied(), b = boek(), u = uses(), el = $('lb-regel'), vn = esc(voornaam(l)), knop = (wat, tekst, extra = '', klas = '') => `<button class="lb-knop ${klas}" data-lb="${wat}" ${extra}>${tekst}</button>`;
  if (_schrijf) { el.innerHTML = `<p>${_schrijf.length} van hooguit ${b.max} noten</p>${knop('opnieuw', 'Opnieuw', _schrijf.length ? '' : 'disabled', 'lb-knop--licht')}${knop('klaar', `${ic('check')} Bewaren`, _schrijf.length < b.min ? 'disabled' : '')}${knop('stop', 'Stoppen', '', 'lb-knop--licht')}`; return; }
  const telling = `<span class="lb-uses" title="Bardic Inspiration: ${u.over} van ${u.max} over">${Array.from({ length: u.max }, (_, i) => `<i class="${i < u.over ? 'is-vol' : ''}"></i>`).join('')}</span>`;
  const slots = !l || u.over || l.heeft || !bard().acties.some(a => a.id === 'font') ? [] : Object.entries(_h.kracht().slots || {}).filter(([, s]) => s.max > s.used);
  const zin = !l ? 'Tik iemand aan om zijn lied te spelen.' : l.heeft ? `${vn} heeft al een ${l.heeft}. Oefenen mag altijd.`
    : u.over ? `Speel het lied uit en ${vn} krijgt een ${b.die}.` : slots.length ? 'Geen use over. Zet een spell slot in voor een nieuwe:' : 'Geen Bardic Inspiration over. Oefenen mag altijd.';
  el.innerHTML = `${telling}<p>${zin}</p>${slots.map(([n, s]) => knop('slot', `Level ${n}`, `data-w="${n}" title="Nog ${s.max - s.used} over"`, 'lb-knop--licht')).join('')}${l ? knop('auto', _auto ? `${ic('pause')} Stop` : `${ic('play')} Speel het voor me`, '', 'lb-knop--auto') : ''}`;
}
function _kies(id) {
  if (_bezig || _schrijf) return; _stopAuto(); _n = 0; _wie = id === _wie ? '' : id; _teken();
  const b = $('lb-blad'); b.classList.remove('is-vers'); void b.offsetWidth; b.classList.add('is-vers');
}

// ── Spelen ───────────────────────────────────────────────────────────────────
let _vorige = 0;
function _raak(i, p = 0) {
  const b = boek(); if (!b) return;
  const l = lied(), ladder = l?.ladder || MAJEUR;
  _klink(b.instrument, ladder, graad([i, 1, p])); tril($('lb-instrument').querySelector('svg'), i, p, rustig());
  if (_schrijf) return _noteer(i, p, l);
  const nu = l?.noten[_n]; if (!nu || _bezig || i !== nu[0] || p !== nu[2]) return;
  _n++; _stand(); if (_n >= l.noten.length) _uit();
}
async function _speelVoor() {
  const l = lied(); if (!l || _bezig) return;
  _n = 0; _stand(); const mijn = _auto = {}; _tekenRegel();
  for (const [t, d, p] of l.noten) { if (_auto !== mijn) return; _raak(t, p); await wacht(d * l.ms); }
  if (_auto === mijn) { _auto = null; if (!_bezig) _tekenRegel(); }
}
function _stopAuto() { if (!_auto) return; _auto = null; _n = 0; _stand(); _tekenRegel(); }

/** Het lied is uit: slotakkoord, en als het mag gaat de Bardic Inspiration naar wie je koos. */
// De toegift: wat je net noot voor noot bij elkaar zocht, klinkt nog een keer achter
// elkaar in de maat. Alleen als je het zelf speelde. Een tik op de lessenaar of het
// instrument slaat hem over: de die krijgt hij dan meteen.
async function _toegift(b, l) {
  const mijn = _nogEens = {}; _n = 0; _stand(); $('lb-regel').innerHTML = '<p class="lb-gelukt">En nu achter elkaar</p>';
  for (const n of l.noten) {
    if (_nogEens !== mijn || !$('lb-overlay').classList.contains('sb-open')) break;
    _klink(b.instrument, l.ladder, graad(n)); tril($('lb-instrument').querySelector('svg'), n[0], n[2], rustig()); _n++; _stand(); await wacht(n[1] * l.ms);
  }
  _nogEens = null; _n = l.noten.length; _stand();
}

async function _uit() {
  const zelf = !_auto;
  _bezig = true; _stand();
  const b = boek(), l = lied(), geef = mag(), die = b.die;
  try {
    await wacht(zelf ? 420 : 260); if (zelf) await _toegift(b, l);
    speel(akkoord(b.instrument, l.ladder)); $('lb-podium').classList.add('is-uit');
    if (geef) {
      _h.eigenKlik?.();
      const klaar = api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'bard', actie: 'inspireer', doel: l.id });
      const [goed] = await Promise.all([klaar.then(() => true, e => { window._showToast?.(e?.message || 'Dat lukte niet'); return false; }), _vlieg()]);
      await _h.ververs();
      if (goed) { _bezig = false; _n = l.noten.length; _teken(); $('lb-publiek').querySelector('.is-op')?.classList.add('is-vers'); $('lb-regel').innerHTML = `<p class="lb-gelukt">${esc(voornaam(l))} krijgt een ${die}</p>`; _bezig = true; await wacht(1500); }
    } else await wacht(1100);
  } finally { _bezig = false; _n = 0; $('lb-podium').classList.remove('is-uit'); _teken(); }
}
/** De noten laten los van het papier en vliegen naar het portret. */
async function _vlieg() {
  const naar = $('lb-publiek').querySelector('.is-op .lb-portret')?.getBoundingClientRect(); if (!naar || rustig()) return wacht(300);
  const c = college(bard()?.pad), vlieg = c?.vorm ? vormSvg(c.vorm) : ic('music');
  const op = [...$('lb-blad').querySelectorAll('.lb-kop')].map((k, i) => {
    const r = k.getBoundingClientRect(), s = document.createElement('i'); s.className = 'lb-vlieger'; s.innerHTML = vlieg;
    s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`; document.body.append(s);
    const x = naar.left + naar.width / 2 - r.left - r.width / 2, y = naar.top + naar.height / 2 - r.top - r.height / 2;
    return s.animate([{ transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 }, { transform: `translate(calc(-50% + ${x * .3 + (i % 2 ? 50 : -50)}px), calc(-50% + ${y * .25 + 46}px)) scale(1.35)`, opacity: 1, offset: .38 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.35)`, opacity: .9 }],
      { duration: 900, delay: i * 55, easing: 'cubic-bezier(.4, 0, .4, 1)', fill: 'both' }).finished.catch(() => {}).then(() => s.remove());
  });
  await Promise.all(op);
}
async function _slot(n) {
  if (_bezig) return; _bezig = true;
  try { _h.eigenKlik?.(); await api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'bard', actie: 'font', slot: n }); await _h.ververs(); }
  catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; _teken(); }
}

// ── Zelf schrijven ───────────────────────────────────────────────────────────
function _begin(id) { _beheer(false); _wie = id; _n = 0; _schrijf = []; _teken(); }
function _noteer(i, p, l) {
  const nu = performance.now(), b = boek();
  if (_schrijf.length >= b.max) return;
  // Hoe lang je wachtte bepaalt hoe lang de vórige noot klinkt.
  if (_schrijf.length) _schrijf.at(-1)[1] = Math.max(1, Math.min(3, Math.round((nu - _vorige) / (l.ms * 1.25))));
  _vorige = nu; _schrijf.push([i, 1, p]); _tekenBlad(); _tekenRegel();
}
async function _klaar() {
  if (_schrijf.length < boek().min) return;
  const noten = _schrijf.map((n, i) => (i === _schrijf.length - 1 ? [n[0], 3, n[2]] : n));
  if (await _bewaar({ lied: { doel: _wie, noten } })) { _schrijf = null; _teken(); _hoor(_wie); }
}

// ── Beheer ───────────────────────────────────────────────────────────────────
function _beheer(aan) {
  if (aan === _open() || _bezig) return;
  _stopAuto(); _schrijf = null; $('lb-beheer').classList.toggle('is-open', aan); $('lb-beheer-knop').classList.toggle('active', aan);
  if (aan) { _tekenLijst(); $('lb-lijst').scrollTop = 0; } else _teken();
}
function _tekenLijst() {
  const b = boek(); if (!b) return;
  $('lb-lijst').innerHTML = `<h3>Instrument</h3><div class="lb-kast">${Object.entries(INSTRUMENT).map(([id, s]) => `<button data-lb="instrument" data-w="${id}" aria-pressed="${id === b.instrument}">${instrumentSvg(id)}<span>${s.naam}</span></button>`).join('')}</div>
    <h3>Liederen</h3><div class="pc-rijen">${b.liederen.map(l => `<div class="pc-rij lb-rij">${portret(l)}<div class="pc-rij-naam"><b>${esc(l.titel)}</b><small>${esc(l.naam)}${l.zelf ? ' · zelf geschreven' : ''}</small></div>
      <button class="vb-dier-zet" data-lb="hoor" data-w="${esc(l.id)}" title="Laat horen" aria-label="Laat ${esc(l.titel)} horen">${ic('play')}</button>
      <div class="lb-rij-voet"><select data-sfeer="${esc(l.id)}" aria-label="Sfeer">${l.klasse ? `<option value="">${esc(l.klasse)}</option>` : ''}${b.sferen.map(s => `<option value="${s.id}"${s.id === l.sfeer ? ' selected' : ''}>${s.label}</option>`).join('')}</select>
        <button data-lb="ander" data-w="${esc(l.id)}">${ic('refresh-cw')} Ander lied</button><button data-lb="schrijf" data-w="${esc(l.id)}">${ic('pencil')} Zelf schrijven</button>${l.nr || l.zelf ? `<button data-lb="terug" data-w="${esc(l.id)}">${ic('music')} ${l.klasse ? `Lied van de ${esc(l.klasse)}` : 'Eerste lied'}</button>` : ''}</div></div>`).join('')}</div>`;
}
let _hoorNr = 0;
async function _hoor(id) {
  const b = boek(), l = b?.liederen.find(x => x.id === id), nr = ++_hoorNr; if (!l) return;
  for (const n of l.noten) { if (nr !== _hoorNr || !$('lb-overlay').classList.contains('sb-open') || _auto) return; _klink(b.instrument, l.ladder, graad(n)); await wacht(n[1] * l.ms); }
}
async function _bewaar(wat, na) {
  if (_bezig) return false; _bezig = true; _hoorNr++;
  try { await api.put(`/characters/${_h.id}/klassekracht/liedboek`, wat); await _h.ververs(); if (_open()) { const y = $('lb-lijst').scrollTop; _tekenLijst(); $('lb-lijst').scrollTop = y; } na?.(); return true; }
  catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); return false; } finally { _bezig = false; }
}

// ── Op het tafelscherm ───────────────────────────────────────────────────────
/** Hetzelfde lied, met de noten die oplichten terwijl het klinkt. */
export async function moment(d) {
  const l = d.lied; document.getElementById('kk-moment')?.remove();
  const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment lb-moment';
  const wie = d.doel || d.bron, vn = voornaam(wie), c = college(l.college); kleed(el, c);
  el.innerHTML = `${decor(c)}<div class="lb-moment-wie">${d.doel ? `${portret(d.bron)}<span class="lb-moment-pad">${(c?.vorm ? vormSvg(c.vorm) : ic('music')).repeat(3)}</span>` : ''}${portret(wie, 'lb-portret--doel')}</div>
    <div class="lb-blad">${merk(l.college)}<h2>${esc(l.titel)}</h2>${balk(l.noten)}</div>
    <div class="lb-moment-slot">${d.getal != null ? `<b>+${d.getal}</b><span>${esc(vn)} · ${esc(String(d.tekst || 'Bardic Inspiration').replace(/^\+\d+ /, ''))}</span>` : `<b>${esc(d.die || '')}</b><span>Bardic Inspiration voor ${esc(vn)}</span>`}</div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan');
  await wacht(700);
  const koppen = el.querySelectorAll('.lb-noot');
  for (let i = 0; i < l.noten.length; i++) { if (!el.isConnected) return; const n = l.noten[i]; koppen[i].classList.add('is-gespeeld'); _klink(l.instrument, l.ladder, graad(n)); await wacht(n[1] * l.ms); }
  if (!el.isConnected) return;
  speel(akkoord(l.instrument, l.ladder)); el.classList.add('is-vol'); await wacht(3400); el.classList.add('is-weg'); await wacht(900); el.remove();
}

export function openen(h) {
  _h = h; if (!boek()) return;
  _bouw(); wek(); _tekenGeluid(); _wie = h.naar || ''; _n = 0; _schrijf = null; _auto = null;
  $('lb-beheer').classList.remove('is-open'); $('lb-beheer-knop').classList.remove('active');
  const ov = $('lb-overlay'); ov.style.display = '';
  _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
}
export function sluit() {
  const ov = $('lb-overlay'); if (!ov) return;
  _auto = null; _hoorNr++; ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 420);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in iets van jezelf. */
export function bijgewerkt() {
  const ov = $('lb-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return;
  if (!boek()) return sluit();
  if (_open()) _tekenLijst(); else if (!_schrijf && !_auto) _teken();
}
