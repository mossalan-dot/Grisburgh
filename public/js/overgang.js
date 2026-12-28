// ════════════════════════════════════════════════════════════════════════════
//  OVERGANG — binnenkomen, weggaan, wachten en kleine antwoorden
// ════════════════════════════════════════════════════════════════════════════
// Het vervolg op schuif.js, met dezelfde drie afspraken: rond een kwart seconde,
// niets wacht op een beweging, en met *minder beweging* aan staat het stil.
//
//   binnen()  een dienst gaat open als een deur
//   laden()   het wachten daarop, zonder dat het scherm leegklapt
//   dicht()   een venster gaat weg zoals het kwam, alleen sneller
//   skelet    lege vormen op de plek waar straks de inhoud staat
//   ster(), oog(), teller()   een knop die laat zien dat hij je hoorde

export const DEUR = 260, DICHT = 130, OOG = 90;
const EIND = 'cubic-bezier(.2,.75,.25,1)';
const _stil = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const _nu = () => performance.now();

// Een schermlezer hoort het woord dat we niet meer laten zien.
const _woord = (t = 'Laden') => `<span class="wacht-woord" role="status">${t}</span>`;

// ── Een dienst binnenstappen ───────────────────────────────────────────────
// Een dienst tekent zichzelf pas als de server geantwoord heeft, en soms daarna
// nog eens. Daarom wachten we niet op een functie maar op het scherm zelf: komt
// er een scène in de sectie te staan, dan gaat de deur open. Tekent hij binnen
// die tijd opnieuw, dan pakt de nieuwe scène de beweging op waar hij was.
let _bezoek = null;

/** Je loopt naar deze dienst (`null`: je bent ergens anders). */
export function binnen(doos) {
  _bezoek?.kijk?.disconnect();
  clearTimeout(_bezoek?.klok);
  _bezoek = null;
  if (!doos) return;
  const b = _bezoek = { doos, t0: null, open: null, plaat: null };
  b.kijk = new MutationObserver(() => {
    const scene = doos.querySelector('.herberg-scene:not([data-wacht])');
    if (!scene || scene.dataset.binnen) return;
    scene.dataset.binnen = '1';
    if (b.t0 === null) {
      globalThis._hoor?.('deur');
      b.t0 = _nu();
      b.klok = setTimeout(() => b.kijk.disconnect(), 1600);
    }
    if (!_stil()) _deur(scene, b);
  });
  b.kijk.observe(doos, { childList: true });
}

// De plaat hangt aan de scène, of bij de herberg aan de body.
function _plaatUrl(scene) {
  const uit = (el) => /url\(["']?([^"')]+)/.exec(el ? getComputedStyle(el).backgroundImage : '')?.[1];
  return uit(scene) || (document.body.classList.contains('herberg-actief') ? uit(document.body) : '');
}
function _geladen(url) {
  if (!url) return Promise.resolve();
  return new Promise((klaar) => {
    const im = new Image();
    im.onload = im.onerror = klaar;
    im.src = url;
    setTimeout(klaar, 1200);      // een trage plaat houdt niemand buiten
  });
}

function _vanaf(el, frames, opties, t) {
  const a = el?.animate?.(frames, { easing: EIND, ...opties });
  if (a && t > 0) a.currentTime = t;
  return a;
}

function _deur(scene, b) {
  const t = _nu() - b.t0;
  // Het paneel komt meteen: lezen en klikken kan dus al, ook als de plaat er
  // nog niet is. Alleen de deuren wachten op de plaat.
  _vanaf(scene.querySelector('.herberg-content'),
    [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 230, delay: 60, fill: 'backwards' }, t);
  _vanaf(scene.querySelector('.herberg-portrait-wrap'),
    [{ transform: 'scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 230, delay: 120, fill: 'backwards' }, t);

  if (b.open !== null && _nu() - b.open > DEUR) return;
  const doek = document.createElement('div');
  doek.className = 'dienst-deur';
  doek.setAttribute('aria-hidden', 'true');
  doek.innerHTML = '<i></i><i></i>';
  scene.prepend(doek);
  b.plaat ||= _geladen(_plaatUrl(scene)).then(() => { b.open ??= _nu(); });
  b.plaat.then(() => {
    const [l, r] = doek.children, s = _nu() - b.open;
    const op = { duration: DEUR, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' };
    _vanaf(l, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-100%)', opacity: .35 }], op, s);
    _vanaf(r, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(100%)', opacity: .35 }], op, s);
    setTimeout(() => doek.remove(), Math.max(0, DEUR - s) + 30);
  });
}

/**
 * Een dienst haalt zijn gegevens op. Kom je binnen, dan staat er een donkere
 * ruimte met de vorm van het paneel. Ben je er al (je kocht iets), dan blijft
 * alles staan tot het nieuwe er is — alleen klikken kan dan even niet, anders
 * bestel je op een prijslijst van zonet.
 */
export function laden(el) {
  if (!el) return;
  const scene = el.querySelector('.herberg-scene');
  const komtBinnen = _bezoek?.doos === el && _bezoek.t0 === null;
  if (scene && scene.dataset.wacht === undefined && !komtBinnen) { scene.inert = true; return; }
  el.innerHTML = `<div class="herberg-scene" data-wacht><div class="herberg-content sk-vertraagd">${_woord()}
    <span class="sk-licht sk-rond"></span><span class="sk-licht" style="width:46%;height:18px"></span>
    <span class="sk-licht" style="width:78%"></span><span class="sk-licht" style="width:62%"></span>
    <span class="sk-licht" style="width:100%;height:42px"></span><span class="sk-licht" style="width:100%;height:42px"></span>
  </div></div>`;
}

// ── Een venster sluiten ────────────────────────────────────────────────────
// Voor de rest van de app is het venster meteen dicht: `active` is er al af en
// klikken gaat erlangs. Wat je nog ziet is de opmaak van `gaat-dicht`, en die
// geldt alleen zolang `active` er niet staat. Opent er intussen iets anders, dan
// is dat dus gewoon open.
const _klokken = new WeakMap();
export function dicht(ov, na) {
  if (!ov) return;
  clearTimeout(_klokken.get(ov));
  const klaar = () => {
    ov.classList.remove('gaat-dicht');
    if (!ov.classList.contains('active')) na?.();
  };
  if (_stil()) return klaar();
  ov.classList.add('gaat-dicht');
  _klokken.set(ov, setTimeout(klaar, DICHT));
}

// ── Lege vormen ────────────────────────────────────────────────────────────
// Op de maat van wat er komt: er schuift niets op als de inhoud binnenkomt. De
// kop, de filterbalk en de marges verschillen per tabblad; die maten staan bij
// `.sk-raster--…` in theme.css. Ze komen pas na een tel in beeld, zodat een snel
// antwoord geen flits geeft.
const _n = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const BREED = [72, 94, 58, 86, 66, 90];
export const skelet = {
  tegels: (n = 12, waar = '') => `<div class="sk-raster sk-vertraagd${waar ? ` sk-raster--${waar}` : ''}">${_woord()}${
    _n(n, (i) => `<div class="sk-tegel" style="--i:${i}"><i style="width:${BREED[i % 6] * 0.8}%"></i></div>`)}</div>`,
  deuren: (n = 6) => `<div class="vd-deuren sk-deuren sk-vertraagd">${_woord()}${
    _n(n, (i) => `<div class="vd-deur sk-deur" style="--i:${i}"><i></i><i></i></div>`)}</div>`,
  regels: (n = 4, woord = 'Laden') => `<div class="sk-regels sk-vertraagd">${_woord(woord)}${
    _n(n, (i) => `<i style="width:${BREED[i % 6]}%;--i:${i}"></i>`)}</div>`,
  kop: () => '<div class="section-banner section-banner--entity sk-kop" aria-hidden="true"><i></i><i></i></div>',
};

/**
 * Zet de lege vormen neer — tenzij hier al iets staat. Een tabblad waar je net
 * was hoort er gewoon weer te zijn; het nieuwe komt er vanzelf overheen. Wie er
 * kijkt telt mee: wat een DM zag mag niet blijven staan voor de speler die
 * daarna op hetzelfde scherm inlogt.
 */
export function wacht(el, html, sel) {
  const st = globalThis.window?.app?.state || {};
  const wie = `${st.role || ''}|${st.characterId || ''}`;
  if (sel && el.dataset.wachtWie === wie && el.querySelector(sel)) return false;
  el.dataset.wachtWie = wie;
  el.innerHTML = html;
  return true;
}

// ── Kleine antwoorden ──────────────────────────────────────────────────────
// Een klik op de ster of het oog tekent het kaartje opnieuw, en dan is de knop
// die je indrukte er niet meer. Ze krijgen dus geen knop maar een manier om hem
// te vinden, en geven terug wat je ná het hertekenen aanroept.

/** De ster springt op (aan) of zakt even in (uit). */
export function ster(vind, aan) {
  if (aan) globalThis._hoor?.('ster');
  if (_stil()) return () => {};
  const t0 = _nu();
  const speel = () => {
    const t = _nu() - t0;
    if (t > 320) return;
    _vanaf(vind(), aan
      ? [{ transform: 'scale(1)' }, { transform: 'scale(.7)', offset: .2 }, { transform: 'scale(1.45) rotate(18deg)', offset: .55 }, { transform: 'none' }]
      : [{ transform: 'scale(1)' }, { transform: 'scale(.72)', offset: .4 }, { transform: 'none' }],
      { duration: 320, easing: 'ease-out' }, t);
  };
  if (aan) _vonken(vind());
  speel();
  return speel;
}

// Los van het kaartje, op de pagina: dan kan het hertekenen ze niet wissen.
function _vonken(knop) {
  const r = knop?.getBoundingClientRect?.();
  if (!r?.width) return;
  const v = document.createElement('div');
  v.className = 'ster-vonken';
  v.setAttribute('aria-hidden', 'true');
  v.style.left = `${r.left + r.width / 2}px`;
  v.style.top  = `${r.top + r.height / 2}px`;
  v.innerHTML = _n(7, (i) => `<i style="--h:${Math.round(i * 360 / 7 + 12)}deg;--v:${i % 2 ? 30 : 23}px"></i>`);
  document.body.appendChild(v);
  setTimeout(() => v.remove(), 480);
}

/** Het oog knippert: het gaat dicht, en open met het nieuwe icoon erin. */
export function oog(vind) {
  const plaat = () => vind()?.querySelector?.('svg');
  const eerst = plaat();
  if (_stil() || !eerst) return () => {};
  const t0 = _nu();
  const toe = eerst.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }],
    { duration: OOG, easing: 'ease-in', fill: 'forwards' });
  return () => {
    const rest = Math.max(0, OOG - (_nu() - t0));
    const nu = plaat();
    // `backwards` houdt het nieuwe oog dicht tot het oude dicht geweest was.
    nu?.animate([{ transform: 'scaleY(.08)' }, { transform: 'scaleY(1.12)', offset: .7 }, { transform: 'none' }],
      { duration: 170, delay: rest, easing: 'ease-out', fill: 'backwards' });
    toe.cancel();
  };
}

/** Een tellertje: gaat het omhoog, dan rolt het nieuwe getal van onderen in. */
export function teller(el, naar) {
  if (!el) return;
  const van = Number(el.dataset.stand ?? el.textContent) || 0;
  el.dataset.stand = naar;
  clearTimeout(_klokken.get(el));
  if (_stil() || naar <= van) { el.textContent = naar; return; }
  el.innerHTML = `<span class="tel-rol"><i aria-hidden="true">${van || ''}</i><b>${naar}</b></span>`;
  el.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .4 }, { transform: 'none' }],
    { duration: 300, easing: 'ease-out' });
  _klokken.set(el, setTimeout(() => { el.textContent = el.dataset.stand; }, 280));
}

/**
 * Een trilling bij een groot moment. Alleen op een telefoon die het kan (Safari op een iPhone niet), en
 * nooit met *minder beweging*. Klein houden: wie bij elke knop trilt, trilt nergens meer om.
 */
export const TRIL = { twintig: [40, 50, 40, 50, 160], een: [220], zegel: [25, 30, 60], beurt: [70, 60, 70], level: [50, 60, 50, 60, 50, 60, 240] };
export function tril(soort) {
  if (_stil() || !TRIL[soort]) return false;
  try { return !!globalThis.navigator?.vibrate?.(TRIL[soort]); } catch { return false; }
}

if (typeof window !== 'undefined') window._overgang = { tril, binnen, laden, dicht, skelet, wacht, ster, oog, teller };
