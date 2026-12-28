// ════════════════════════════════════════════════════════════════════════════
//  SCHUIF — bladeren tussen kaartjes en wisselen van tabblad
// ════════════════════════════════════════════════════════════════════════════
// Het gewone navigeren versprong: een volgend kaartje stond er ineens, en van
// een tabblad veranderde alleen de tekstkleur. Hier zeggen we welke kánt je op
// ging. Drie afspraken, want dit zie je honderd keer per avond:
//
//   • onder een kwart seconde;
//   • **niets wacht op een beweging.** De handeling gaat meteen door, en wie
//     sneller klikt dan het beeld krijgt gewoon het volgende kaartje;
//   • met *minder beweging* aan gebeurt er hier niets.
//
// Wat het raster doet bij zoeken en filteren staat bij `_flip` in
// render-campagne.js; dat is dezelfde meetkunde als het openklappen van een tegel.

const UIT = 130, IN = 210, STREEP = 240, PANEEL = 190;
const EIND = 'cubic-bezier(.2,.75,.25,1)';
const _stil = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Hoe ver het blad je vinger volgt: eerst één op één, daarna steeds stroever. */
export function sleep(dx) {
  const w = Math.abs(dx);
  return Math.sign(dx) * (w <= 80 ? w : 80 + (w - 80) * 0.35);
}

/**
 * Van welk gebaar is dit het begin? Pas beslissen als er genoeg beweging is, en
 * daarna nooit meer omslaan: wie leest en een beetje schuin veegt, wil niet dat
 * het blad halverwege opzij begint te lopen.
 */
export function gebaar(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (x < 12 && y < 12) return null;
  return x > y * 1.5 ? 'opzij' : 'omlaag';
}

/**
 * Je vinger ging omhoog: was dit een veeg? -1 is terug, 1 is verder, 0 is niets.
 * Ver genoeg telt altijd. Een korte tik opzij telt ook, als hij maar snel was.
 * `eind` is de snelheid op het laatste moment (pixels per milliseconde): wie het
 * blad halverwege weer terugduwt, bedenkt zich en blijft waar hij was.
 */
export function veeg(dx, dy, ms, eind = dx / Math.max(1, ms)) {
  const x = Math.abs(dx);
  if (x < Math.abs(dy) * 1.5) return 0;
  if (eind * dx < 0 && Math.abs(eind) > 0.2) return 0;
  return x >= 50 || (x >= 18 && Math.abs(eind) > 0.4) ? -Math.sign(dx) : 0;
}
/** Hoe snel ging je vinger de laatste honderdste seconden? `punten`: [plek, tijd]. */
export function tempo(punten, nu) {
  const l = punten.filter(p => nu - p[1] < 90), a = l[0], b = l.at(-1);
  return a && b[1] - a[1] > 8 ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
}
/** Een venster dat je omlaag trok: gaat het dicht? Ver genoeg, of met een zwiep. */
export const laatVallen = (dy, snel, hoog) => snel > -0.15 && (dy > Math.min(150, hoog * 0.24) || (dy > 24 && snel > 0.5));

/** Waar het streepje begint, uitgedrukt in het streepje van de nieuwe tab. */
export function streepVan(oud, nieuw, inzet = 10) {
  const bOud = Math.max(4, oud.width - 2 * inzet), bNieuw = Math.max(4, nieuw.width - 2 * inzet);
  return {
    dx: (oud.left + oud.width / 2) - (nieuw.left + nieuw.width / 2),
    schaal: bOud / bNieuw,
    // De balk mag afbreken (Diensten heeft er negen). Over twee regels heen
    // glijdt het streepje niet: dat zou schuin door de tekst lopen.
    zelfdeRegel: Math.abs(oud.top - nieuw.top) < 6,
  };
}

// Een blok dat opzij schuift maakt zijn scrollbak even breder, en dan flitst er
// een schuifbalk langs. Zolang er iets beweegt klemmen we die bak af; het
// tellertje is er voor als twee bewegingen elkaar overlappen.
const _klemmen = new WeakMap();
function _klem(el, ms) {
  if (!el) return;
  _klemmen.set(el, (_klemmen.get(el) || 0) + 1);
  el.classList.add('schuif-klem');
  setTimeout(() => {
    const n = _klemmen.get(el) - 1;
    _klemmen.set(el, n);
    if (!n) el.classList.remove('schuif-klem');
  }, ms + 30);
}
function _scrollbak(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
  }
  return null;
}

// ── Bladeren in een venster ────────────────────────────────────────────────
// Een `plek` zegt wat er beweegt: `bak` is het venster dat blijft staan, `lijf`
// het deel dat eruit schuift. Het gewone venster heeft er een, het
// spreukvenster een andere.
export const VENSTER = {
  bak:   () => document.querySelector('#modal-overlay .modal'),
  lijf:  () => document.getElementById('m-body'),
  titel: () => document.getElementById('m-title')?.parentElement,
};

let _w = null;      // de lopende wissel: { richting, plek, el, uit }
let _dx = 0;        // hoe ver het blad onder je vinger verschoven is

/** Je vinger is op het blad: het blad loopt mee. */
export function volg(dx, plek = VENSTER) {
  if (_stil()) return;
  const el = plek.lijf();
  if (!el) return;
  _dx = sleep(dx);
  plek.bak()?.classList.add('schuif-klem');
  el.style.transform = `translateX(${_dx}px)`;
}

// ── Een venster omlaag trekken ─────────────────────────────────────────────
// Op een telefoon ligt een venster als een blad papier over het scherm, en het
// kruisje zit in de verste hoek. Vanaf de bovenkant trek je het dus gewoon weg.
let _valt = null;
/** Staat hier iets in wat je zelf typte? Een leeg of onaangeraakt veld telt niet: bijna elk kaartje van de DM heeft er een. */
export const ingevuld = (el) => [...el.querySelectorAll('textarea, input, [contenteditable="true"]')].some(v =>
  v.isContentEditable || (/^(checkbox|radio)$/.test(v.type) ? v.checked !== v.defaultChecked : v.type !== 'hidden' && v.value !== v.defaultValue));
/** Mag dit gebaar het venster meenemen? Niet als je leest, en niet als je iets invult. */
export function magTrekken(doel, modal, lijf) {
  if (_stil() || !modal || !globalThis.matchMedia?.('(pointer: coarse)').matches) return false;
  if (modal.querySelector('#entity-form') || ingevuld(modal)) return false;
  for (let n = doel; n && n !== modal; n = n.parentElement) {
    if (n.dataset?.geenVeeg !== undefined || /^(input|select|canvas|video|audio)$/i.test(n.tagName) || n.classList?.contains('leaflet-container')) return false;
    if (n.scrollTop > 0) return false;
  }
  return !lijf?.contains(doel) || lijf.scrollTop <= 0;
}
export function trek(dy, modal, waas) {
  _valt = Math.max(0, dy);
  modal.style.transform = `translateY(${_valt}px)`;
  modal.style.transition = 'none';
  if (waas) waas.style.setProperty('--trek', Math.min(1, _valt / 420).toFixed(3));
}
/** Losgelaten. `sluit` brengt hem weg; doen we niets, dan veert hij terug. */
export function trekLos(snel, modal, waas, sluit) {
  const dy = _valt; _valt = null;
  if (dy === null || !modal) return false;
  const weg = laatVallen(dy, snel, modal.offsetHeight);
  modal.style.transition = '';
  if (weg) { sluit(dy); waas?.style.removeProperty('--trek'); return true; }
  modal.style.transform = '';
  waas?.style.removeProperty('--trek');
  if (dy > 1) modal.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 260, easing: EIND });
  return false;
}
/** Geen tegel om naar terug te gaan: het blad valt verder van het scherm, vanaf waar je hem losliet. */
export function valWeg(modal, dy) {
  modal.style.transform = '';
  const a = modal.animate([{ transform: `translateY(${dy}px)` }, { transform: `translateY(${Math.max(dy + 160, modal.offsetHeight)}px)` }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
  // Pas loslaten als hij echt dicht is, anders staat hij een beeldje lang terug.
  setTimeout(() => a.cancel(), 240);
}

/** Vinger los zonder dat er iets kwam: het blad veert terug. */
export function los(plek = VENSTER) {
  if (_dx) _veer(plek, _dx);
}

function _vingerWeg(plek) {
  const el = plek.lijf(), dx = _dx;
  _dx = 0;
  if (el) el.style.transform = '';
  if (dx && !_klemmen.get(plek.bak())) plek.bak()?.classList.remove('schuif-klem');
  return dx;
}

function _veer(plek, dx) {
  const el = plek.lijf();
  _vingerWeg(plek);
  if (!el?.animate) return;
  _klem(plek.bak(), 260);
  el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 260, easing: EIND });
}

// Er kwam geen volgende (of hij kwam niet binnen): alles terug zoals het stond.
function _herstel(w, stoot) {
  if (_w !== w) return;
  _w = null;
  clearTimeout(w.klok);
  w.uit?.cancel();
  if (stoot) _veer(w.plek, w.dx || -w.richting * 22);
}

/**
 * Blader. `doe(richting)` opent de buur en geeft `false` terug als er geen is —
 * dan veert het blad terug, zodat je merkt dat je aan het eind bent.
 */
export function blader(richting, doe, plek = VENSTER) {
  const el = plek.lijf();
  if (_stil() || !el?.animate) { _vingerWeg(plek); return doe(richting); }
  const dx = _vingerWeg(plek);
  _w?.uit?.cancel();
  clearTimeout(_w?.klok);
  const w = _w = { richting, plek, el, dx };
  w.frames = [
    { transform: `translateX(${dx}px)`, opacity: 1 },
    { transform: `translateX(${dx - richting * 56}px)`, opacity: 0 },
  ];
  _klem(plek.bak(), UIT + IN);
  // Meteen weg, ook als het volgende kaartje nog van de server moet komen: dan
  // zie je in elk geval dat je veeg aankwam.
  w.uit = el.animate(w.frames, { duration: UIT, easing: 'ease-in', fill: 'forwards' });
  // Een netwerk dat hapert mag nooit een leeg venster achterlaten.
  w.klok = setTimeout(() => _herstel(w), 2500);
  const r = doe(richting);
  if (r === false) { _herstel(w, true); return r; }
  Promise.resolve(r).then((v) => _herstel(w, v === false), () => _herstel(w));
  return r;
}

/**
 * Vlak vóór het venster opnieuw gevuld wordt. Geeft `null` als er niet
 * gebladerd wordt, en anders de functie die je ná het vullen aanroept.
 */
export function wissel(plek = VENSTER) {
  const w = _w;
  if (!w || w.plek !== plek) return null;
  _w = null;
  clearTimeout(w.klok);
  const bak = plek.bak(), oud = w.el;
  // Het oude blad is op dit moment nog onderweg. Een kopie maakt zijn beweging
  // af, op de plek waar hij gebleven was, terwijl het echte blad al vol staat
  // met het volgende.
  const t = Number(w.uit.currentTime) || 0;
  bak?.querySelectorAll(':scope > .schuif-spook').forEach(s => s.remove());
  const spook = bak && oud?.isConnected && t < UIT ? _spook(oud, bak) : null;
  const top = oud?.scrollTop || 0;
  w.uit.cancel();
  return () => {
    // Pas nu in het venster: het spreukvenster leegt zijn hele bak bij het
    // vullen, en dan zou de kopie meteen weer weg zijn.
    if (spook) {
      bak.appendChild(spook);
      spook.scrollTop = top;
      spook.animate(w.frames, { duration: UIT, easing: 'ease-in', fill: 'forwards' }).currentTime = t;
      setTimeout(() => spook.remove(), UIT - t + 20);
    }
    const van = (px) => [{ transform: `translateX(${w.richting * px}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
    _klem(plek.bak(), IN);
    plek.lijf()?.animate(van(56), { duration: IN, easing: EIND });
    plek.titel?.()?.animate(van(18), { duration: IN, easing: EIND });
  };
}

/** Het venster gaat dicht: niets mag onzichtbaar achterblijven. */
export function stop() {
  _vingerWeg(VENSTER);
  if (!_w) return;
  clearTimeout(_w.klok);
  _w.uit?.cancel();
  _w = null;
}

// Een kopie zonder ids (die mogen maar één keer bestaan) die nergens op reageert.
function _spook(el, bak) {
  const a = bak.getBoundingClientRect(), s = getComputedStyle(bak);
  const s0 = _w0(el);
  const k = el.cloneNode(true);
  k.removeAttribute('id');
  k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  k.querySelectorAll('video, audio, iframe').forEach(x => x.remove());
  // Een gekopieerd plaatje laadt opnieuw, en zijn `onerror` zoekt dan een ouder
  // die er niet is.
  k.querySelectorAll('[onerror], [onload]').forEach(x => { x.removeAttribute('onerror'); x.removeAttribute('onload'); });
  k.classList.add('schuif-spook');
  k.setAttribute('aria-hidden', 'true');
  k.inert = true;
  k.style.padding = getComputedStyle(el).padding;
  Object.assign(k.style, {
    left:  `${s0.left - a.left - parseFloat(s.borderLeftWidth)}px`,
    top:   `${s0.top - a.top - parseFloat(s.borderTopWidth)}px`,
    width: `${s0.width}px`, height: `${s0.height}px`,
  });
  return k;
}
// De plek zónder de verschuiving die er nu op loopt.
function _w0(el) {
  const r = el.getBoundingClientRect();
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  return { left: r.left - m.m41, top: r.top - m.m42, width: r.width, height: r.height };
}

// ── Het gouden streepje onder de tabs ──────────────────────────────────────
// Het streepje is het `::after` van de actieve knop, en dus telkens een ander.
// `element.animate(…, { pseudoElement })` laat het nieuwe beginnen waar het
// oude ophield; zo glijdt er één streepje, zonder extra element in elke balk.
const BALKEN = [
  { knop: '.detail-tab',     nav: '.detail-tab-nav', aan: 'detail-tab--active', id: 'dtab',   inzet: 11 },
  { knop: '.dm-subtab-btn',  nav: '.dm-subtab-nav',  aan: 'active',             id: 'subtab', inzet: 0 },
  { knop: '.player-subtab',  nav: '.player-subtabs', aan: 'active',             id: 'tab',    inzet: 10 },
];

const _plekIn = (knop, nav) => {
  const r = knop.getBoundingClientRect(), n = nav.getBoundingClientRect();
  return { left: r.left - n.left + nav.scrollLeft, top: r.top - n.top, width: r.width };
};

/** Meld dat deze knop de actieve tab wordt. Aanroepen vóór de wissel. */
export function tab(knop) {
  const b = knop && BALKEN.find(x => knop.matches(x.knop));
  const nav = b && knop.closest(b.nav);
  const oud = nav?.querySelector(`${b.knop}.${b.aan}`);
  if (!oud || oud === knop || _stil()) return;
  const knoppen = [...nav.querySelectorAll(b.knop)];
  const w = { b, nav, id: knop.dataset[b.id], van: _plekIn(oud, nav),
              richting: knoppen.indexOf(knop) > knoppen.indexOf(oud) ? 1 : -1 };
  // Sommige tabs van de Meesterkamer bouwen hun hele balk opnieuw op, en soms
  // pas na een antwoord van de server. Dus kijken we een halve seconde of de
  // nieuwe er staat; daarna is het moment voorbij.
  const tot = performance.now() + 500;
  const kijk = () => {
    const navs = w.nav.isConnected ? [w.nav] : [...document.querySelectorAll(b.nav)];
    for (const n of navs) {
      const nu = n.querySelector(`${b.knop}.${b.aan}`);
      if (nu && nu.dataset[b.id] === w.id && nu.getClientRects().length) return _glij(w, n, nu);
    }
    if (performance.now() < tot) setTimeout(kijk, 30);
  };
  setTimeout(kijk, 0);
}

function _glij(w, nav, nu) {
  const s = streepVan(w.van, _plekIn(nu, nav), w.b.inzet);
  const begin = s.zelfdeRegel ? `translateX(${s.dx}px) scaleX(${s.schaal})` : 'scaleX(0)';
  try {
    nu.animate([{ transform: begin }, { transform: 'none' }],
      { duration: STREEP, easing: EIND, pseudoElement: '::after' });
  } catch { /* oudere browser: dan springt het streepje, zoals vroeger */ }
  // Op een telefoon past de balk niet. Vegen bracht je dan op een tab die je
  // niet zag staan.
  if (nav.scrollWidth > nav.clientWidth + 4) {
    nav.scrollTo({ left: nu.offsetLeft - (nav.clientWidth - nu.offsetWidth) / 2, behavior: 'smooth' });
  }
  const bak = _scrollbak(nav);
  if (bak) _klem(bak, PANEEL);
  for (let el = nav.nextElementSibling; el; el = el.nextElementSibling) {
    if (!el.getClientRects().length) continue;
    el.animate([{ transform: `translateX(${w.richting * 16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: PANEEL, easing: EIND });
  }
}

if (typeof document !== 'undefined') {
  // In de vangfase, dus vóór de knop zelf iets doet: dan staat het oude streepje
  // er nog. De tabs van de speler melden zich in `_setPlayerSubTab`, want daar
  // kom je ook door te vegen.
  document.addEventListener('click', (e) => {
    tab(e.target.closest?.('.detail-tab, .dm-subtab-btn'));
  }, true);
  window._schuif = { blader, wissel, volg, los, stop, tab, gebaar, veeg, tempo, magTrekken, trek, trekLos, valWeg, VENSTER };
}
