// ════════════════════════════════════════════════════════════════════════════
//  DOEK — schuiven en zoomen, voor het prikbord, de kaarten en de dungeons
// ════════════════════════════════════════════════════════════════════════════
// Drie schermen met elk hun eigen gebaren: het ene kende alleen een muis, het
// andere zoomde met vaste stapjes. Hier staat het één keer, met pointer events:
// dat is één soort gebeurtenis voor muis, vinger en pen.
//
// Een stand is `{ x, y, z }`: waar de linkerbovenhoek van het doek staat in het
// venster, en hoe groot het is. Tekenen doet het scherm zelf, in `zet(stand)`.

const _stil = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const tussen = (v, a, b) => Math.max(a, Math.min(b, v));

/** De stand waarbij het hele doek in beeld is. `rand` is de lucht eromheen, `boven` en `onder` wat een balk inneemt. */
export function past(vw, vh, w, h, { rand = 24, max = 1, boven = 0, onder = 0 } = {}) {
  const ruim = vh - boven - onder, z = Math.min(max, Math.max(.01, Math.min((vw - 2 * rand) / w, (ruim - 2 * rand) / h)));
  return { x: (vw - w * z) / 2, y: boven + (ruim - h * z) / 2, z };
}
/** Zoomen terwijl het punt onder je vinger blijft waar het is. */
export const omPunt = (s, z, px, py) => ({ z, x: px - (px - s.x) * z / s.z, y: py - (py - s.y) * z / s.z });
/** Twee vingers: waar ze begonnen en waar ze nu zijn. Wat eronder lag, ligt er nog onder. */
export function knijp(s, a0, b0, a1, b1, min, max) {
  const d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) || 1, d1 = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]);
  const z = tussen(s.z * d1 / d0, min, max), m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2];
  return { z, x: m1[0] - (m0[0] - s.x) * z / s.z, y: m1[1] - (m0[1] - s.y) * z / s.z };
}
/** Je kunt het doek niet kwijtraken: er blijft altijd een stuk van in beeld. */
export function klem(s, vw, vh, w, h, over = 90) {
  const as = (p, v, m) => tussen(p, Math.min(over, v) - m, v - Math.min(over, v));
  return { z: s.z, x: as(s.x, vw, w * s.z), y: as(s.y, vh, h * s.z) };
}
/** Midden in beeld, met een punt van het doek (in doekmaat). */
export const midden = (vw, vh, px, py, z, boven = 0) => ({ z, x: vw / 2 - px * z, y: boven + (vh - boven) / 2 - py * z });

/**
 * Maakt een venster dat je kunt verschuiven en zoomen.
 *   zet(s)      tekent de stand
 *   maat()      `[breed, hoog]` van het doek; leeg voor een bord zonder rand
 *   ruimte()    `{ rand, max, boven, onder }` voor *passend*
 *   pak(e)      geeft `true` als het scherm deze aanraking zelf afhandelt (een vorm tekenen),
 *               of `{ beweeg(dx,dy), los(bewogen), houd }` om iets te slepen
 *   dubbel(e)   dubbelklik of dubbeltik; geeft `false` als er niet gezoomd mag worden
 *   stop()      er kwam een tweede vinger bij: breek af waar je mee bezig was
 */
export function maakDoek(venster, { zet, maat = () => null, ruimte = () => ({}), min = .15, max = 5, pak, dubbel, stop } = {}) {
  let s = { x: 0, y: 0, z: 1 }, passend = false, reis = 0, sleep = null, knijpt = null, tik = null, slik = false;
  const af = new AbortController(), o = { signal: af.signal }, vingers = new Map();
  const doos = () => { const r = venster.getBoundingClientRect(); return [r.width, r.height, r.left, r.top]; };
  const plek = (e) => { const [, , l, t] = doos(); return [e.clientX - l, e.clientY - t]; };
  const nu = (n) => { const m = maat(), [w, h] = doos(); s = m && w ? klem(n, w, h, m[0], m[1]) : n; zet(s); };
  const stopReis = () => { reis++; };
  const bereik = () => { const m = maat(), [w, h] = doos(); return m && w ? Math.min(min, past(w, h, ...m, ruimte()).z) : min; };

  function naar(n, meteen) {
    const nr = ++reis, van = { ...s };
    if (meteen || _stil() || !globalThis.requestAnimationFrame) { nu(n); return; }
    const t0 = performance.now(), stap = () => {
      if (nr !== reis) return;
      const t = Math.min(1, (performance.now() - t0) / 300), f = 1 - (1 - t) ** 3;
      nu(t < 1 ? { x: van.x + (n.x - van.x) * f, y: van.y + (n.y - van.y) * f, z: van.z + (n.z - van.z) * f } : n);
      if (t < 1) requestAnimationFrame(stap);
    };
    requestAnimationFrame(stap);
  }
  const passen = (meteen) => { const m = maat(), [w, h] = doos(); if (!m || !w) return; naar(past(w, h, ...m, ruimte()), meteen); passend = true; };
  const zoom = (f, px, py, meteen) => { const [w, h] = doos(); passend = false; naar(omPunt(s, tussen(s.z * f, bereik(), max), px ?? w / 2, py ?? h / 2), meteen); };

  // Dubbelklikken: twee keer zo groot, en na de grootste stap weer passend.
  function dubbeltik(e) {
    if (dubbel?.(e) === false) return;
    if (s.z >= max * .98) passen(); else zoom(2, ...plek(e));
  }

  venster.addEventListener('pointerdown', (e) => {
    slik = false;                                                // ook voor een knop: een verse tik is nooit een restje van slepen
    if (e.button > 0 || e.target.closest?.('button, input, textarea, select, a')) return;
    stopReis(); vingers.set(e.pointerId, plek(e));
    if (vingers.size === 2) {
      clearTimeout(sleep?.klok); if (sleep?.ding?.los) sleep.ding.los(false); if (sleep) stop?.(); sleep = null; tik = null;
      const [a, b] = [...vingers.values()]; knijpt = { s: { ...s }, a, b }; slik = true; return;
    }
    if (vingers.size > 2) return;
    const ding = pak?.(e) || null;
    if (ding === true) { sleep = { eigen: true }; return; }
    const [x, y] = plek(e);
    sleep = { id: e.pointerId, x, y, s: { ...s }, ding, vrij: !(ding?.houd && e.pointerType !== 'mouse'), ver: false };
    // Met een vinger is slepen eerst schuiven. Pas als je hem even stilhoudt, pak je het ding op.
    if (!sleep.vrij) { const d = sleep; d.klok = setTimeout(() => { if (sleep !== d || d.ver) return; d.vrij = true; d.ding.op?.(); }, 330); }
    if (e.pointerType === 'mouse') e.preventDefault();
  }, o);

  globalThis.addEventListener?.('pointermove', (e) => {
    if (!vingers.has(e.pointerId)) return;
    vingers.set(e.pointerId, plek(e));
    if (knijpt) { const [a, b] = [...vingers.values()]; if (!b) return; passend = false; nu(knijp(knijpt.s, knijpt.a, knijpt.b, a, b, bereik(), max)); return; }
    if (!sleep || sleep.eigen || sleep.id !== e.pointerId) return;
    const [x, y] = plek(e), dx = x - sleep.x, dy = y - sleep.y;
    if (!sleep.ver) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 4 : 9)) return;
      sleep.ver = true; slik = true; clearTimeout(sleep.klok);
      if (!sleep.vrij) sleep.ding = null;                        // te vroeg bewogen: dan was het schuiven
      venster.classList?.add(sleep.ding ? 'is-sleep' : 'is-schuif');
    }
    if (sleep.ding) sleep.ding.beweeg?.(dx, dy, e); else { passend = false; nu({ z: s.z, x: sleep.s.x + dx, y: sleep.s.y + dy }); }
  }, o);

  const klaar = (e) => {
    if (!vingers.delete(e.pointerId)) return;
    venster.classList?.remove('is-sleep', 'is-schuif');
    if (knijpt) { if (vingers.size < 2) { knijpt = null; sleep = null; vingers.clear(); } return; }
    const d = sleep; sleep = null; if (!d || d.eigen) return;
    clearTimeout(d.klok); d.ding?.los?.(d.ver && e.type !== 'pointercancel');
    if (d.ver || e.type === 'pointercancel' || e.pointerType === 'mouse') { tik = null; return; }
    // Een vinger kent geen `dblclick` op elk toestel, dus tellen we zelf.
    const t = performance.now(), [x, y] = plek(e);
    if (tik && t - tik.t < 320 && Math.hypot(x - tik.x, y - tik.y) < 26) { tik = null; slik = true; dubbeltik(e); } else tik = { t, x, y };
  };
  globalThis.addEventListener?.('pointerup', klaar, o); globalThis.addEventListener?.('pointercancel', klaar, o);
  // Na slepen komt er nog een klik achteraan; die hoort er niet bij.
  venster.addEventListener('click', (e) => { if (slik) { slik = false; e.stopPropagation(); e.preventDefault(); } }, { ...o, capture: true });
  venster.addEventListener('dblclick', (e) => { if (e.pointerType === 'touch' || e.sourceCapabilities?.firesTouchEvents || e.target.closest?.('button, input, textarea')) return; e.preventDefault(); dubbeltik(e); }, o);
  venster.addEventListener('wheel', (e) => {
    e.preventDefault(); stopReis(); passend = false;
    const stapje = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    nu(omPunt(s, tussen(s.z * Math.exp(-tussen(stapje, -120, 120) * (e.ctrlKey ? .01 : .0022)), bereik(), max), ...plek(e)));
  }, { ...o, passive: false });
  venster.addEventListener('keydown', (e) => {
    if (e.target !== venster) return;
    const d = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
    if (d) naar({ z: s.z, x: s.x + d[0], y: s.y + d[1] }); else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); else if (e.key === '0') passen(); else return;
    passend = e.key === '0'; e.preventDefault(); e.stopPropagation();
  }, o);
  // Een gekantelde telefoon: stond alles in beeld, dan blijft dat zo.
  if (globalThis.ResizeObserver) { const kijk = new ResizeObserver(() => { if (passend) passen(true); }); kijk.observe(venster); af.signal.addEventListener('abort', () => kijk.disconnect()); }

  return {
    get stand() { return { ...s }; }, get passend() { return passend; }, doos,
    zet: (n, meteen = true) => { passend = false; naar(n, meteen); }, naar: (n) => { passend = false; naar(n); },
    passen, zoom, weg: () => { reis++; af.abort(); },
    /** Een punt op het scherm, in doekmaat. */
    punt: (e) => { const [x, y] = plek(e); return [(x - s.x) / s.z, (y - s.y) / s.z]; },
  };
}
