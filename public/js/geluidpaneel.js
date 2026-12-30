// ════════════════════════════════════════════════════════════════════════════
//  HET GELUIDSPANEEL — drie schuiven en één knop, voor dit toestel
// ════════════════════════════════════════════════════════════════════════════
// Hier hangt het mengpaneel uit klankbord.js aan een venstertje. Elke schuif laat
// bij het loslaten horen waar hij over gaat, dus er is geen uitleg nodig.
import { isStil, opWijzig, stand, zet, zetStil } from './klankbord.js?v=1';
import { hoor } from './klanken.js?v=5';

const SCHUIF = [
  { k: 'spel',  naam: 'Momenten en spellen', teken: 'sparkles', proef: () => hoor('voltooid') },
  { k: 'klein', naam: 'Kleine klanken',      teken: 'dice',     proef: () => hoor('munt') },
  { k: 'sfeer', naam: 'Sfeer',               teken: 'flame',    proef: null },
];
const ic = (n) => window.icon(n);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);

export function paneelHtml() {
  const s = stand(), uit = isStil(), a = window.soundManager?.ambianceState?.() || {};
  return `<div class="gp-kop"><span>${ic(uit ? 'volume-x' : 'volume-2')} ${uit ? 'Geluid staat uit' : 'Geluid staat aan'}</span>
      ${window._helpBtn?.('geluid') || ''}<button type="button" class="gp-aan" data-gp="aan">${uit ? 'Zet aan' : 'Zet uit'}</button></div>
    ${SCHUIF.map(x => `<label class="gp-rij${uit ? ' is-uit' : ''}"><span>${ic(x.teken)} ${x.naam}</span>
      <input type="range" min="0" max="1" step="0.05" value="${s[x.k]}" data-kraan="${x.k}"${uit ? ' disabled' : ''}></label>`).join('')}
    ${a.active ? `<div class="gp-nu"><span>${esc(a.label || 'Sfeer')} ${a.enabled ? 'speelt' : 'speelt hier niet'}</span>
      <button type="button" class="gp-aan" data-gp="sfeer">${a.enabled ? 'Demp' : 'Speel hier'}</button></div>` : ''}`;
}

let _el = null;
const _dicht = () => { _el?.remove(); _el = null; document.removeEventListener('pointerdown', _buiten, true); document.removeEventListener('keydown', _toets, true); };
const _buiten = (e) => { if (!e.target.closest('#geluidpaneel, [data-geluidpaneel], #help-modal')) _dicht(); };
const _toets = (e) => { if (e.key === 'Escape') { e.stopPropagation(); _dicht(); } };
const _teken = () => { if (_el && !_el.contains(document.activeElement?.closest?.('input[type=range]'))) _el.innerHTML = paneelHtml(); };

export function open(knop) {
  if (_el) return _dicht();
  _el = Object.assign(document.createElement('div'), { id: 'geluidpaneel', className: 'geluidpaneel', innerHTML: paneelHtml() });
  _el.setAttribute('role', 'dialog'); _el.setAttribute('aria-label', 'Geluid');
  document.body.appendChild(_el);
  const r = knop?.getBoundingClientRect?.(), b = _el.offsetWidth;
  _el.style.top = `${(r ? r.bottom : 50) + 8}px`;
  _el.style.left = `${Math.max(8, Math.min(innerWidth - b - 8, (r ? r.right : innerWidth) - b))}px`;
  _el.addEventListener('input', (e) => { const k = e.target.dataset.kraan; if (k) zet({ [k]: +e.target.value }); });
  _el.addEventListener('change', (e) => { SCHUIF.find(x => x.k === e.target.dataset.kraan)?.proef?.(); e.target.blur?.(); });
  _el.addEventListener('click', (e) => {
    const d = e.target.closest('[data-gp]')?.dataset.gp;
    if (d === 'aan') { zetStil(!isStil()); if (!isStil()) hoor('voltooid'); }
    if (d === 'sfeer') { window.soundManager?.toggleAmbiance?.(); _teken(); }
  });
  document.addEventListener('pointerdown', _buiten, true); document.addEventListener('keydown', _toets, true);
}

// De knoppen (kopbalk en tafelscherm) tonen de stand.
export function knoppen() {
  const uit = isStil();
  document.querySelectorAll('[data-geluidpaneel]').forEach(k => {
    k.innerHTML = ic(uit ? 'volume-x' : 'volume-2'); k.classList.toggle('is-stil', uit);
    k.title = uit ? 'Geluid staat uit' : 'Geluid'; k.setAttribute('aria-label', k.title);
  });
}
opWijzig(() => { knoppen(); _teken(); });
window._geluidPaneel = { open, knoppen, teken: _teken };
setTimeout(knoppen);   // `icon` hoort bij app.js, en dat is dan pas klaar
