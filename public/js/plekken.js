// ════════════════════════════════════════════════════════════════════════════
//  PLEKKEN — de lijst naast de kaart, en welke namen er bij de spelden passen
// ════════════════════════════════════════════════════════════════════════════
// Alleen html en rekenwerk; de kaart zelf staat in render-kaart.js.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n) => globalThis.window?.icon?.(n) ?? '';
const _plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Welke namen passen er? Een speld staat met zijn punt op `x, y` (in beeldpunten);
 * zijn naam (`b` breed) komt eronder. Een naam mag niet over een andere naam of een
 * andere speld heen vallen; wat niet past, wacht tot je verder inzoomt.
 */
export function namenPassen(spelden, hoog = 24) {
  const bezet = spelden.map((s, i) => ({ i, l: s.x - 15, r: s.x + 15, t: s.y - 38, o: s.y }));
  return spelden.map((s, i) => {
    if (!s.b) return false;
    const n = { i, l: s.x - s.b / 2 - 3, r: s.x + s.b / 2 + 3, t: s.y + 1, o: s.y + 1 + hoog };
    if (bezet.some(b => b.i !== i && n.l < b.r && n.r > b.l && n.t < b.o && n.o > b.t)) return false;
    bezet.push(n); return true;
  });
}

const _abc = (a, b) => a.naam.localeCompare(b.naam, 'nl');

/** Wat er in de lijst staat, in groepen: eerst wat op je wacht, dan de kaart, dan wat er nog bij kan. */
export function groepen({ pins, locaties, vrij, dm, q = '' }) {
  const w = _plat(q).split(/\s+/).filter(Boolean), loc = new Map(locaties.map(l => [l.id, l]));
  const past = (r) => w.every(x => _plat(`${r.naam} ${r.type}`).includes(x));
  const rij = (p) => { const l = loc.get(p.locId); return { id: p.id, loc: p.locId, l, naam: p.locName || (p.visibility === 'vague' ? 'Nog onbekend' : l?.name) || 'Nog onbekend', type: p.visibility === 'vague' && !dm ? '' : l?.data?.locType || '', stand: p.visibility, wie: p.pending ? p.placedByName || '' : null }; };
  const op = pins.map(rij).filter(past).sort(_abc);
  return [
    { sleutel: 'wacht', kop: dm ? 'Voorgesteld door je spelers' : 'Door jou voorgesteld', rijen: op.filter(r => r.wie !== null) },
    { sleutel: 'op', kop: 'Op de kaart', rijen: op.filter(r => r.wie === null) },
    { sleutel: 'vrij', kop: dm ? 'Nog niet op de kaart' : 'Zelf op de kaart zetten', rijen: vrij.map(l => ({ loc: l.id, l: loc.get(l.id) || l, naam: l.name, type: (loc.get(l.id) || l).data?.locType || '' })).filter(past).sort(_abc) },
  ].filter(g => g.rijen.length);
}

const _doe = (doe, r, teken, label) => `<button type="button" class="map-mini-btn" data-doe="${doe}" data-id="${esc(r.id)}" data-loc="${esc(r.loc)}" title="${label}" aria-label="${label}: ${esc(r.naam)}">${ic(teken)}</button>`;
export function rijenHtml(o) {
  const g = groepen(o); if (!g.length) return `<p class="pk-niets">${o.q ? 'Niets gevonden.' : 'Er staat nog niets op deze kaart.'}</p>`;
  return g.map(({ sleutel, kop, rijen }) => `<h4 class="wk-kop">${kop}</h4>${rijen.map(r => {
    const onder = [r.type, r.wie ? `van ${r.wie}` : '', o.dm && r.stand === 'hidden' ? 'verborgen' : '', o.dm && r.stand === 'vague' ? 'vaag' : ''].filter(Boolean).join(' · ');
    return `<div class="wk-rij"><button type="button" class="wk-rij-knop" data-doe="${sleutel === 'vrij' ? 'zet' : 'naar'}" data-loc="${esc(r.loc)}"><span class="wk-rij-icoon">${r.naam === 'Nog onbekend' ? '?' : o.icoon(r.l)}</span><span><b>${esc(r.naam)}</b>${onder ? `<i>${esc(onder)}</i>` : ''}</span>${sleutel === 'vrij' ? ic('plus') : ''}</button>${o.dm && sleutel === 'wacht' ? _doe('goed', r, 'check', 'Goedkeuren') : ''}${o.dm && sleutel !== 'vrij' ? _doe('weg', r, sleutel === 'wacht' ? 'x' : 'trash', sleutel === 'wacht' ? 'Afwijzen' : 'Van de kaart halen') : ''}</div>`;
  }).join('')}`).join('');
}
