// ════════════════════════════════════════════════════════════════════════════
//  BORD — het missiebord, de wereldkaart en de relatiemap
// ════════════════════════════════════════════════════════════════════════════
// Drie schermen waar dingen een plek hebben. Verspringt er iets, dan moet je
// het terugzoeken; zie je het gaan, dan niet. Zelfde afspraken als in schuif.js:
// kort, niets wacht erop, en met *minder beweging* gebeurt er hier niets.

const VLUCHT = 460, SCHUIF = 240, ZOOM = 240;
const EIND = 'cubic-bezier(.2,.75,.25,1)';
const _stil = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const _nu = () => performance.now();

// ── Het missiebord ─────────────────────────────────────────────────────────
// Het bord wordt na elke wijziging opnieuw getekend, en bij je eigen klik twee
// keer: eenmaal door jou en eenmaal door de melding van de server. Dus onthouden
// we buiten de pagina waar elk briefje hing en wanneer het vertrok, en pakt een
// hertekening de beweging op waar hij was.
let _hing = null;             // { breed, plek: Map(id → { x, y, kolom }) }
const _loopt = new Map();     // id → { dx, dy, t0, ver }

/** Wie er bewogen is tussen twee standen van het bord. `ver`: hij kreeg een andere kolom, of hij is nieuw. */
export function verhuisd(oud, nieuw) {
  const uit = [];
  for (const [id, p] of nieuw) {
    const o = oud.get(id);
    if (!o) uit.push({ id, dx: 0, dy: -26, ver: true });
    else if (Math.abs(o.x - p.x) > 1 || Math.abs(o.y - p.y) > 1) uit.push({ id, dx: o.x - p.x, dy: o.y - p.y, ver: o.kolom !== p.kolom });
  }
  return uit;
}

/** Aanroepen als het bord net getekend is. */
export function hang(bord) {
  if (!bord) return;
  const b = bord.getBoundingClientRect(), plek = new Map(), el = new Map();
  for (const k of bord.querySelectorAll('.quest-card')) {
    const r = k.getBoundingClientRect(); if (!r.width) continue;      // een kolom die op je telefoon niet in beeld staat
    el.set(k.dataset.qid, k);
    plek.set(k.dataset.qid, { x: r.left - b.left, y: r.top - b.top, kolom: k.closest('.prikbord-col')?.dataset.status });
  }
  const was = _hing; _hing = { breed: b.width, kolom: bord.dataset.kolom, plek };
  // Een ander formaat of een andere kolom op je telefoon is geen verhuizing.
  if (_stil() || !was || was.breed !== b.width || was.kolom !== bord.dataset.kolom) { _loopt.clear(); return; }
  const weg = verhuisd(was.plek, plek);
  if (weg.some(v => v.ver)) globalThis._hoor?.('prikker');
  for (const v of weg) _loopt.set(v.id, { ...v, t0: _nu() });
  for (const [id, v] of _loopt) {
    const k = el.get(id), t = _nu() - v.t0, duur = v.ver ? VLUCHT : SCHUIF;
    if (!k?.animate || t > duur) { _loopt.delete(id); continue; }
    // `translate` en `rotate` staan los van `transform`: het briefje houdt dus zijn eigen scheve stand.
    // Hij draait om zijn punaise, dus om het midden van zijn bovenrand.
    const a = k.animate(v.ver ? [
      { translate: `${v.dx}px ${v.dy}px`, rotate: '0deg', scale: 1.05, zIndex: 30, easing: 'cubic-bezier(.3,0,.2,1)' },
      { translate: '0 0', rotate: `${v.dx > 0 ? -7 : 7}deg`, scale: 1, zIndex: 30, offset: .55 },
      { rotate: `${v.dx > 0 ? 3.4 : -3.4}deg`, offset: .74 }, { rotate: `${v.dx > 0 ? -1.4 : 1.4}deg`, offset: .89 },
      { translate: '0 0', rotate: '0deg', scale: 1, zIndex: 1 },
    ].map(f => ({ ...f, transformOrigin: '50% 0' })) : [{ translate: `${v.dx}px ${v.dy}px` }, { translate: '0 0' }], { duration: duur, easing: v.ver ? 'linear' : EIND });
    a.currentTime = t;
  }
}

// ── De wereldkaart ─────────────────────────────────────────────────────────
let _zoom = null;
/**
 * Verander de zoom, en laat het beeld erheen lopen. `doe` zet de nieuwe maat en
 * plek; wij meten ervoor en erna. Klik je nog eens terwijl hij loopt, dan begint
 * de volgende bij wat je op dat moment zag.
 */
export function zoomNaar(doek, doe) {
  const van = doek?.getBoundingClientRect?.();
  stopZoom();
  doe();
  if (!van?.width || _stil() || !doek.animate) return;
  const na = doek.getBoundingClientRect(), s = van.width / na.width; if (!na.width || Math.abs(s - 1) < .005 && Math.abs(van.left - na.left) < 1 && Math.abs(van.top - na.top) < 1) return;
  const eigen = doek.style.transform || '', dx = van.left + van.width / 2 - na.left - na.width / 2, dy = van.top + van.height / 2 - na.top - na.height / 2, o = { duration: ZOOM, easing: EIND };
  _zoom = [doek.animate([{ transform: `translate(${dx}px, ${dy}px) ${eigen} scale(${s})` }, { transform: `${eigen} scale(1)` }], o)];
  // De spelden zitten op de kaart en zouden meegroeien; die houden we even groot.
  const stappen = Array.from({ length: 9 }, (_, i) => ({ scale: 1 / (s + (1 - s) * i / 8), transformOrigin: '0 0', offset: i / 8 }));
  for (const p of doek.querySelectorAll('.map-pin')) _zoom.push(p.animate(stappen, o));
}

/** Het wiel en je vinger verzetten de kaart zelf: dan geen lopende zoom eroverheen. */
export const stopZoom = () => { _zoom?.forEach(a => a.cancel()); _zoom = null; };

// ── De relatiemap ──────────────────────────────────────────────────────────
/** Het raam waardoor je naar het bord kijkt, tussen twee standen in. */
export const raam = (a, b, f) => Object.fromEntries(['x', 'y', 'w', 'h'].map(k => [k, a[k] + (b[k] - a[k]) * f]));
let _reis = 0;
/** Reis van het ene raam naar het andere. `zet` krijgt elk beeld een raam; wie intussen zelf sleept, wint (`stopReis`). */
export function reis(van, naar, zet) {
  const nr = ++_reis; if (_stil() || !globalThis.requestAnimationFrame) { zet(naar); return; }
  const t0 = _nu(), stap = () => { if (nr !== _reis) return; const t = Math.min(1, (_nu() - t0) / 320); zet(t < 1 ? raam(van, naar, 1 - (1 - t) ** 3) : naar); if (t < 1) requestAnimationFrame(stap); };
  requestAnimationFrame(stap);
}
export const stopReis = () => { _reis++; };
/** Het bord komt op: eerst hangen de kaartjes, dan lopen de draden ertussen. */
export function spanDraden(svg) {
  if (_stil() || !svg) return;
  const n = svg.querySelectorAll('.rel-node'), d = svg.querySelectorAll('.rel-edge-line');
  n.forEach((k, i) => k.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: Math.min(i, 14) * 22, fill: 'backwards', easing: 'ease-out' }));
  d.forEach((k, i) => { const l = k.getTotalLength?.() || 0; if (l) k.animate([{ strokeDasharray: `0 ${l}` }, { strokeDasharray: `${l} 0` }], { duration: 380, delay: 200 + Math.min(i, 20) * 22, fill: 'backwards', easing: 'ease-in-out' }); });
}

if (typeof window !== 'undefined') window._bord = { hang, zoomNaar, stopZoom, reis, stopReis, spanDraden };
