// ── Een dier erbij: het hok gaat open ──
//
// Een adoptie was een berichtje van drie tellen, terwijl er iemand bij de party
// komt. Nu schuift het traliewerk omhoog, stapt het dier naar buiten, loopt zijn
// spoor over het scherm en valt zijn naambordje op zijn plek. Daarna mag je hem
// aaien, zo lang als je wilt.
//
// De beweging staat helemaal in de css (`.ad-`); hier staat alleen wat erin hangt.
import { spoor, afdruk } from './sporen.js?v=5';

const W = () => globalThis.window || {};
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TAFEL_MS = 13000;

export function hokHtml({ naam, soort = '', dier = '', speed = '', baasje = '', beeld = '', tafel = false }) {
  const wat = `${dier} ${soort}`.trim() || naam, eigen = soort && soort !== naam ? soort : '';
  return `<div class="ad-vel">
    <button type="button" class="ad-hok" aria-label="Aai ${esc(naam)}"><span class="ad-licht"></span>
      <span class="ad-dier">${afdruk(wat, speed)}${beeld ? `<img src="${esc(beeld)}" alt="" onerror="this.remove()">` : ''}</span>
      <span class="ad-tralies"><i></i></span></button>
    <div class="ad-label"><strong>${esc(naam)}</strong>${eigen ? `<span>${esc(eigen)}</span>` : ''}</div>
    <p class="ad-zin">${tafel && baasje ? `${esc(baasje)} heeft er een vriend bij.` : 'Loopt vanaf nu met jullie mee.'}</p>
    <div class="ad-spoor">${spoor(wat, speed, { b: 500, h: 60 })}</div>
    ${tafel ? '' : `<button type="button" class="ad-knop">Kom maar mee, ${esc(naam)}</button>`}
  </div>`;
}

export function welkom(d) {
  if (!d?.naam) return;
  document.querySelector('.ad-achter')?.remove();
  const tafel = !!W()._isDisplayMode, van = document.activeElement, el = document.createElement('div');
  el.className = `ad-achter${tafel ? ' is-tafel' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${d.naam} is jullie metgezel`);
  el.innerHTML = hokHtml({ ...d, tafel }); document.body.append(el);
  void el.offsetWidth; el.classList.add('is-op', 'gaat');
  W().soundManager?.groep?.('adoptie', 'hok');
  const dicht = () => { document.removeEventListener('keydown', toets, true); el.classList.remove('is-op'); setTimeout(() => el.remove(), 450); van?.isConnected && van.focus?.(); };
  const toets = (e) => { if (e.key === 'Escape') { e.stopPropagation(); dicht(); } };
  const aai = () => {
    const h = document.createElement('span'), g = Math.random() * 24 - 12; h.className = 'ad-hart'; h.style.cssText = `--x:${25 + Math.random() * 50}%;--g:${g}deg`; h.innerHTML = W().icon?.('heart') || '';
    el.querySelector('.ad-hok').append(h); setTimeout(() => h.remove(), 1300);
    el.style.setProperty('--g', `${g / 3}deg`); el.classList.remove('is-aai'); void el.offsetWidth; el.classList.add('is-aai');
    W()._hoor?.('aai');
  };
  document.addEventListener('keydown', toets, true);
  el.querySelector('.ad-hok').addEventListener('click', aai);
  el.querySelector('.ad-knop')?.addEventListener('click', dicht);
  el.querySelector('.ad-knop')?.focus({ preventScroll: true });
  if (tafel) setTimeout(() => el.isConnected && dicht(), TAFEL_MS);
  return el;
}
