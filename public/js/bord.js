// ════════════════════════════════════════════════════════════════════════════
//  BORD — het missiebord en het opkomen van het prikbord
// ════════════════════════════════════════════════════════════════════════════
// Schermen waar dingen een plek hebben. Verspringt er iets, dan moet je
// het terugzoeken; zie je het gaan, dan niet. Zelfde afspraken als in schuif.js:
// kort, niets wacht erop, en met *minder beweging* gebeurt er hier niets.

const VLUCHT = 460, SCHUIF = 240;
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

// ── Het prikbord ───────────────────────────────────────────────────────────
/** Het bord komt op: eerst hangen de kaartjes, dan lopen de draden ertussen. */
export function spanDraden(bord) {
  if (_stil() || !bord) return;
  const n = bord.querySelectorAll('.pk-kaart'), d = bord.querySelectorAll('.pk-touw');
  n.forEach((k, i) => k.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: Math.min(i, 14) * 22, fill: 'backwards', easing: 'ease-out' }));
  d.forEach((k, i) => { const l = k.getTotalLength?.() || 0; if (l) k.animate([{ strokeDasharray: `0 ${l}` }, { strokeDasharray: `${l} 0` }], { duration: 380, delay: 200 + Math.min(i, 20) * 22, fill: 'backwards', easing: 'ease-in-out' }); });
}

if (typeof window !== 'undefined') window._bord = { hang, spanDraden };
