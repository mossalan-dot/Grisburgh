// ════════════════════════════════════════════════════════════════════════════
//  LEVEN — de gewone schermen reageren op wat er verandert
// ════════════════════════════════════════════════════════════════════════════
// De grote momenten (een brief, een level-up, Rage) hadden hun regie al; de
// alledaagse schermen stonden stil. Je HP versprong, je beurs versprong, een
// spell slot wisselde van kleur. Dit bestand geeft die drie een beweging, plus
// de mist in een dungeon en de lucht in de herberg.
//
// **Een beweging moet een hertekening overleven.** Het spelersblad wordt bij
// elke wijziging met `innerHTML` opnieuw opgebouwd — en bij je eigen klik twee
// keer: één keer door de klik, en een tel later door het socketbericht. Een
// CSS-`transition` ziet daar niets van (het element is nieuw, dus er is geen
// "vorige" stand; zo had de HP-balk al jaren een overgang die nooit speelde) en
// een gewone animatie wordt halverwege weggegooid. Daarom onthoudt `verloop()`
// buiten de DOM wat er veranderde én wanneer, en pakt elke hertekening de
// beweging op waar hij was (`currentTime`).
//
// **Het is sfeer, geen mededeling.** Wat er staat klopt meteen; de beweging komt
// erbovenop. Wie *minder beweging* aan heeft staan mist dus niets.

const DUUR = 900;
const MIST = 2200;
const _stand = new Map();      // sleutel → { waarde, van, t0 }

const _nu   = () => performance.now();
const _stil = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Meld de huidige waarde. Geeft `{ van, t }` zolang de overgang loopt (`t` = ms
 * onderweg), en anders null. De eerste keer is er niets veranderd: openen is
 * geen gebeurtenis.
 */
export function verloop(sleutel, waarde, duur = DUUR, nu = _nu()) {
  const oud = _stand.get(sleutel);
  if (!oud) { _stand.set(sleutel, { waarde, van: waarde, t0: -Infinity }); return null; }
  if (oud.waarde !== waarde) { oud.van = oud.waarde; oud.waarde = waarde; oud.t0 = nu; }
  const t = nu - oud.t0;
  return t < duur ? { van: oud.van, t } : null;
}

/** Leg een waarde vast zónder beweging: iemand typte hem zelf in. */
export function stilZetten(sleutel, waarde) {
  _stand.set(sleutel, { waarde, van: waarde, t0: -Infinity });
}

// Speel een Web Animation af vanaf het punt waar hij hoort te zijn.
function _speel(el, frames, opties, t) {
  if (!el?.animate) return;
  const a = el.animate(frames, opties);
  a.currentTime = t;
}

// Een zwevend "−7" of "+12". Bewust een lósse tekst en geen teller in het veld
// zelf: de plus- en minknop lezen dat veld uit, dus wie doorklikt terwijl het
// getal nog loopt, zou een tussenstand opslaan.
function _zweef(houder, verschil, t) {
  if (!houder || !verschil) return;
  const s = document.createElement('span');
  s.className = `leven-zweef leven-zweef--${verschil < 0 ? 'af' : 'bij'}`;
  s.textContent = `${verschil < 0 ? '−' : '+'}${Math.abs(verschil)}`;
  s.setAttribute('aria-hidden', 'true');
  s.style.animationDelay = `${-t}ms`;
  // Een timer en geen `animationend`: in een verborgen subtabblad loopt een
  // animatie niet, en dan dook de "−24" van daarstraks op bij het wisselen.
  setTimeout(() => s.remove(), Math.max(0, DUUR - t));
  houder.appendChild(s);
}

// ── HP en beurs op het spelersblad ──────────────────────────────────────────
export function hpSleutel(charId) { return `hp:${charId}`; }
export function muntSleutel(charId, gedeeld, munt) { return `munt:${gedeeld ? 'groep' : charId}:${munt}`; }

/** Na het tekenen van het spelersblad. `munten` = { fl, kn, cl }. */
function blad(el, { charId, hp, pct, munten, gedeeld }) {
  if (!el || !charId) return;
  const stil = _stil();
  // De hartslag bij weinig HP loopt door over een hertekening heen: elk nieuw
  // blad valt in op dezelfde tel.
  el.querySelector('.player-dashboard')?.style.setProperty('--hart-fase', `${-Math.round(_nu() % 1400)}ms`);
  if (hp != null) {
    const v  = verloop(hpSleutel(charId), hp);
    const vp = verloop(`${hpSleutel(charId)}:pct`, pct);
    if (!stil && vp) _speel(el.querySelector('.player-dash-hp-bar'),
      [{ width: `${vp.van}%` }, { width: `${pct}%` }], { duration: DUUR, easing: 'cubic-bezier(.2,.7,.3,1)' }, vp.t);
    if (v?.t === 0) globalThis._hoor?.(hp < v.van ? 'hpAf' : 'hpBij', { deel: Math.abs(hp - v.van) / Math.max(1, hp, v.van) });
    if (!stil && v) {
      const held = el.querySelector('.player-hp-hero');
      const kleur = hp < v.van ? '178,40,26' : '214,160,40';
      _speel(held, [
        { boxShadow: `0 0 0 0 rgba(${kleur},0)`, background: `rgba(${kleur},0)` },
        { boxShadow: `0 0 26px 6px rgba(${kleur},.42)`, background: `rgba(${kleur},.13)`, offset: .18 },
        { boxShadow: `0 0 0 0 rgba(${kleur},0)`, background: `rgba(${kleur},0)` },
      ], { duration: DUUR, easing: 'ease-out' }, v.t);
      _zweef(el.querySelector('.player-hp-nums'), hp - v.van, v.t);
    }
  }
  // De ringen om de portretten: die van jezelf (in de kop én in de partyrij) en
  // die van wie er met je meeloopt.
  el.querySelectorAll('.party-hp-ring-fill[data-ring]').forEach(c => {
    const naar = Number(c.dataset.pct) || 0;
    const v = verloop(`ring:${c.dataset.ring}`, naar);
    if (stil || !v) return;
    const omtrek = 2 * Math.PI * Number(c.getAttribute('r'));
    const deel = (p) => `${(omtrek * p / 100).toFixed(1)}px ${omtrek.toFixed(1)}px`;
    _speel(c, [{ strokeDasharray: deel(v.van) }, { strokeDasharray: deel(naar) }],
      { duration: DUUR, easing: 'cubic-bezier(.2,.7,.3,1)' }, v.t);
  });
  for (const m of ['fl', 'kn', 'cl']) {
    const nu = Number(munten?.[m]) || 0;
    const v  = verloop(muntSleutel(charId, gedeeld, m), nu);
    if (v?.t === 0) globalThis._hoor?.('munt', { bij: nu > v.van });
    if (stil || !v) continue;
    const item = el.querySelector(`#dash-cur-${m}`)?.closest('.player-currency-item');
    // De munt tolt om zijn as.
    _speel(item?.querySelector('.player-currency-coin > span'),
      [{ transform: 'rotateY(0)' }, { transform: 'rotateY(720deg)' }],
      { duration: DUUR, easing: 'cubic-bezier(.15,.6,.3,1)' }, v.t);
    _zweef(item, nu - v.van, v.t);
  }
}

// ── De beurs in een dienst of winkel ────────────────────────────────────────
// Hier mag het getal wél lopen: het is tekst, niemand leest hem uit.
const _los = (cl) => { const a = Math.abs(cl), k = cl < 0 ? -1 : 1;
  return { fl: k * Math.floor(a / 100), kn: k * Math.floor((a % 100) / 10), cl: k * (a % 10) }; };

function beurzen() {
  if (_stil()) return;
  document.querySelectorAll('.dienst-beurs[data-beurs]').forEach(pil => {
    if (!pil.offsetParent) return;              // een verborgen sectie blijft in de DOM staan
    const naar = Number(pil.dataset.beurs);
    const v = verloop(`pil:${pil.dataset.beursVan}`, naar);
    const tekst = pil.querySelector('.dienst-beurs-tel');
    if (!v || !tekst || pil.dataset.loopt) return;
    if (v.t === 0) globalThis._hoor?.('munt', { bij: naar > v.van });
    pil.dataset.loopt = '1';
    pil.classList.add(naar < v.van ? 'dienst-beurs--af' : 'dienst-beurs--bij');
    const eind = tekst.textContent, t0 = _nu() - v.t;
    (function stap() {
      const p = Math.min(1, (_nu() - t0) / DUUR);
      if (p >= 1 || !pil.isConnected) {
        tekst.textContent = eind;
        delete pil.dataset.loopt;
        pil.classList.remove('dienst-beurs--af', 'dienst-beurs--bij');
        return;
      }
      tekst.textContent = window._muntKort(_los(Math.round(v.van + (naar - v.van) * (1 - (1 - p) ** 3))));
      requestAnimationFrame(stap);
    })();
  });
}

// ── Spell slots ─────────────────────────────────────────────────────────────
// Een vrij slot is een vol bolletje. Afvinken laat het leeglopen, een rust vult
// ze weer — na elkaar, zodat je ziet hoeveel je er terugkrijgt.
function slots(zone, { charId, lvl, used }) {
  if (!zone || !charId) return;
  const v = verloop(`slot:${charId}:${lvl}`, used, DUUR + 600);
  if (v?.t === 0) globalThis._hoor?.(used > v.van ? 'slotAf' : 'slotVol', { aantal: Math.abs(used - v.van) });
  if (!v || _stil()) return;
  const [a, b] = [Math.min(v.van, used), Math.max(v.van, used)];
  const klasse = used > v.van ? 'sb-slot-dot--leeg' : 'sb-slot-dot--vol';
  [...zone.querySelectorAll('.sb-slot-dot')].slice(a, b).forEach((dot, i) => {
    dot.style.setProperty('--slot-wacht', `${i * 110 - v.t}ms`);
    dot.classList.add(klasse);
  });
}

// ── De mist in een dungeon ──────────────────────────────────────────────────
// Welke kamers er nét open zijn. `render-dungeon.js` tekent daarvoor in het
// mistmasker geen dichte kamervorm maar een groeiende cirkel, afgeknipt op de
// kamer; `mistLoop()` laat hem groeien.
const _open = new Map();       // kaart|groep → Map(kamer → t0)
let _aangekondigd = null;      // wat de socket net meldde

/** De server zegt welke kamer openging — nodig voor een scherm dat hem nog nooit tekende. */
function mistMelding({ dungeonId, groupId, roomId } = {}) {
  _aangekondigd = { sleutel: `${dungeonId}|${groupId}`, roomId, t: _nu() };
}

export function mistNieuw(dungeonId, groupId, onthuld, nu = _nu()) {
  const sleutel = `${dungeonId}|${groupId}`;
  const vorige  = _open.get(sleutel);
  const verse   = _aangekondigd?.sleutel === sleutel && nu - _aangekondigd.t < 10000 ? _aangekondigd.roomId : null;
  const stand   = new Map();
  for (const id of onthuld) {
    if (vorige) stand.set(id, vorige.get(id) ?? nu);
    else        stand.set(id, id === verse ? nu : -Infinity);
  }
  if (verse && stand.has(verse)) _aangekondigd = null;
  _open.set(sleutel, stand);
  if (_stil()) return new Map();
  return new Map([...stand].filter(([, t0]) => nu - t0 < MIST).map(([id, t0]) => [id, nu - t0]));
}

let _mistLoopt = false;
function mistLoop() {
  const zet = () => {
    const cirkels = document.querySelectorAll('[data-mist-r]');
    let bezig = false;
    cirkels.forEach(c => {
      const p = Math.min(1, (_nu() - Number(c.dataset.mistT0)) / MIST);
      c.setAttribute('r', Number(c.dataset.mistR) * (1 - (1 - p) ** 2));
      if (p < 1) bezig = true;
    });
    return bezig;
  };
  // Tekenframes staan stil in een tabblad dat niet voor ligt; een timer niet.
  // Zonder dit vangnet bleef een kamer daar dicht terwijl hij onthuld is.
  setTimeout(zet, MIST + 100);
  if (_mistLoopt) return;
  _mistLoopt = true;
  (function stap() { if (zet()) requestAnimationFrame(stap); else _mistLoopt = false; })();
}

/** Het stukje masker voor een kamer die nu opentrekt. `vorm` = de kamer als SVG. */
export function mistMasker(id, vorm, [cx, cy], straal, t) {
  // De rand van het verloop is doorzichtig, dus pas op 1/0,6 van de straal is
  // de hele kamer echt vrij.
  return `<clipPath id="dng-mist-${id}">${vorm}</clipPath>
    <circle cx="${cx}" cy="${cy}" r="0" fill="url(#dng-mist-verloop)" clip-path="url(#dng-mist-${id})"
      data-mist-r="${straal / 0.6}" data-mist-t0="${_nu() - t}"/>`;
}

// ── De lucht in een dienst ──────────────────────────────────────────────────
// Dezelfde deeltjes als op het tafelscherm (`_SFEREN` in app.js), alleen minder.
// Een dienst erbij is een regel hier. Facties doet bewust niet mee: dat is licht
// perkament, en daar zie je een lichtpuntje niet.
export const DIENST_LUCHT = {
  herberg:   'haard',         // vonken
  tempel:    'lichtmis',      // opstijgend kaarslicht
  ursula:    'sterrennacht',  // fonkelend, zonder richting
  magizoo:   'dauw',          // sporen en pollen
  gock:      'havenstad',     // stof in lamplicht
  tweespalt: 'kerker',
  woekeraar: 'schaduwrijk',
  markt:     'amberwoud',     // dwarrelend blad
};

// De herberg hangt zijn plaat aan de body; elke andere dienst heeft hem op zijn
// eigen scene staan, en die dekt alles eronder af. Daar moet de lucht er dus ín.
// Zo'n scene wordt bij elke klik opnieuw getekend: de wacht legt dan dezelfde
// laag terug in de nieuwe.
let _luchtWacht = null;
function _luchtIn(sectie, el) {
  const s = document.getElementById(`section-${sectie}`);
  if (!s) return;
  const leg = () => {
    const scene = s.querySelector('.herberg-scene');
    if (scene && el.parentNode !== scene) scene.prepend(el);
  };
  leg();
  _luchtWacht = new MutationObserver(leg);
  _luchtWacht.observe(s, { childList: true });
}

function lucht(sectie) {
  const sfeer = DIENST_LUCHT[sectie];
  const er = document.getElementById('dienst-lucht');
  if (er?.dataset.sfeer === sfeer) return;
  er?.remove();
  _luchtWacht?.disconnect(); _luchtWacht = null;
  if (!sfeer || _stil()) return;
  const el = document.createElement('div');
  el.id = 'dienst-lucht';
  el.dataset.sfeer = sfeer;
  el.className = `dienst-lucht sfeer--${sfeer}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<i class="dienst-gloed"></i><i class="dienst-gloed dienst-gloed--twee"></i>${
    window._emberHtml?.(sfeer, innerWidth < 700 ? 12 : 28) || ''}`;
  // Vooraan in de body: zelfde z-index als `#app`, dus hij ligt er net achter.
  if (sectie === 'herberg') document.body.prepend(el);
  else { el.classList.add('dienst-lucht--in'); _luchtIn(sectie, el); }
}

// ── Een zeldzaam voorwerp in je hand ────────────────────────────────────────
// Het kaartje kantelt naar je muis en het licht glijdt mee. Eén luisteraar op
// het document, want het raster wordt telkens opnieuw opgebouwd. Een vinger
// kantelt niet (die schuift de pagina); daar loopt het licht mee met het
// scrollen: `_folie()`.
const KANTEL = '.entity-card.tegel[data-rarity]:not(.tegel--open):not([data-rarity="common"])';
let _gekanteld = null;

/** Waar de muis is, als hoek (graden) en als lichtplek (procenten). */
export function kantel(x, y, max = 11) {
  const h = (v) => Math.max(0, Math.min(1, v));
  const [a, b] = [h(x), h(y)];
  return { ry: (a - 0.5) * 2 * max, rx: (0.5 - b) * 2 * max, lx: a * 100, ly: b * 100 };
}
function _kantelLos() {
  if (!_gekanteld) return;
  _gekanteld.classList.remove('tegel--kantelt');
  _gekanteld.style.transform = '';
  _gekanteld = null;
}
function _kantelBij(e) {
  const t = e.pointerType === 'mouse' && !_stil() ? e.target.closest?.(KANTEL) : null;
  if (t !== _gekanteld) _kantelLos();
  if (!t) return;
  // Meten zonder de kanteling zelf, anders kantelt hij van zijn eigen kanteling.
  const w = t.offsetWidth, h = t.offsetHeight, r = t.getBoundingClientRect();
  const k = kantel((e.clientX - (r.left + r.width / 2)) / w + 0.5, (e.clientY - (r.top + r.height / 2)) / h + 0.5);
  _gekanteld = t;
  t.classList.add('tegel--kantelt');
  t.style.transform = `perspective(700px) rotateX(${k.rx.toFixed(1)}deg) rotateY(${k.ry.toFixed(1)}deg) scale(1.04)`;
  t.style.setProperty('--lx', `${k.lx.toFixed(0)}%`);
  t.style.setProperty('--ly', `${k.ly.toFixed(0)}%`);
}
globalThis.document?.addEventListener('pointermove', _kantelBij, { passive: true });
globalThis.document?.addEventListener('pointerleave', _kantelLos);

/** Het licht op een kaartje waarvan het midden op `midden` van een scherm van `hoogte` staat. */
export function foliePlek(midden, hoogte) {
  const p = Math.max(0, Math.min(1, midden / hoogte));
  return { lx: Math.round(85 - p * 70), ly: Math.round(p * 100) };
}
let _folieWacht = false;
function _folie() {
  _folieWacht = false;
  document.querySelectorAll('.kaart-glans--altijd').forEach(g => {
    const r = g.getBoundingClientRect();
    if (!r.height || r.bottom < 0 || r.top > innerHeight) return;   // buiten beeld
    const { lx, ly } = foliePlek(r.top + r.height / 2, innerHeight);
    g.style.setProperty('--lx', `${lx}%`);
    g.style.setProperty('--ly', `${ly}%`);
  });
}
// `capture`, want een scroll-gebeurtenis borrelt niet omhoog en hier schuift de
// sectie, niet de pagina. Hooguit één keer per beeldje.
if (globalThis.matchMedia?.('(hover: none)').matches) {
  document.addEventListener('scroll', () => {
    if (_folieWacht || _stil()) return;
    _folieWacht = true;
    requestAnimationFrame(_folie);
  }, { capture: true, passive: true });
}

// ── Spelden op de kaart ─────────────────────────────────────────────────────
// Welke spelden er sinds je vorige blik op deze kaart bij zijn gekomen. Dat
// staat in `localStorage` en niet in het geheugen: een plek die de DM onthulde
// terwijl je aan het vechten was, ploft neer zodra jij de kaart openslaat. De
// allereerste keer is alles nieuw en dus niets.
const SPELD = 1100;
const _val = new Map();        // sleutel → Map(id → t0)
export function speldenNieuw(sleutel, ids, nu = _nu(), kast = globalThis.localStorage) {
  let oud = null;
  try { oud = JSON.parse(kast.getItem(`speldenGezien:${sleutel}`)); } catch { /* privévenster */ }
  try { kast.setItem(`speldenGezien:${sleutel}`, JSON.stringify(ids)); } catch { /* idem */ }
  const loopt = _val.get(sleutel) || new Map();
  _val.set(sleutel, loopt);
  if (Array.isArray(oud)) ids.filter(id => !oud.includes(id)).forEach((id, i) => loopt.set(id, nu + i * 160));
  for (const [id, t0] of loopt) if (nu - t0 >= SPELD || !ids.includes(id)) loopt.delete(id);
  return new Map([...loopt].map(([id, t0]) => [id, nu - t0]));
}
function spelden(laag, sleutel) {
  // Ligt de onthulmelding er nog overheen, dan wacht de val tot die weg is.
  const melding = document.querySelector('.dramatic-reveal-overlay');
  if (melding) {
    const wacht = new MutationObserver(() => {
      if (melding.isConnected) return;
      wacht.disconnect();
      if (laag.isConnected) spelden(laag, sleutel);
    });
    wacht.observe(document.body, { childList: true });
    return;
  }
  const els = new Map([...laag.querySelectorAll('.map-pin')].map(p => [p.dataset.pinId, p]));
  const vers = speldenNieuw(sleutel, [...els.keys()]);
  if ([...vers.values()].some(t => t <= 0)) globalThis._hoor?.('speld');
  for (const [id, t] of vers) {
    if (_stil()) continue;
    const el = els.get(id);
    el.style.setProperty('--val-wacht', `${-t}ms`);
    el.classList.add('map-pin--valt');
    // Weg na afloop: blijft de klasse staan, dan speelt hij opnieuw bij terugkomst.
    setTimeout(() => el.classList.remove('map-pin--valt'), SPELD - t);
  }
}

// ── Een brief openvouwen ────────────────────────────────────────────────────
function brief(kaart) {
  const vel = kaart?.querySelector('.speler-brief-body');
  if (!vel?.animate || _stil()) return;
  const h = vel.offsetHeight;
  vel.animate([
    { height: '0px', overflow: 'hidden', transform: 'perspective(900px) rotateX(-80deg)', transformOrigin: 'top', opacity: 0 },
    { height: `${h * 0.62}px`, overflow: 'hidden', transform: 'perspective(900px) rotateX(-22deg)', transformOrigin: 'top', opacity: 1, offset: 0.55 },
    { height: `${h}px`, overflow: 'hidden', transform: 'perspective(900px) rotateX(0)', transformOrigin: 'top', opacity: 1 },
  ], { duration: 620, delay: kaart.querySelector('.brief-was') ? 260 : 0, fill: 'backwards', easing: 'cubic-bezier(.3,.6,.3,1)' });
}

if (globalThis.window) window._leven = { blad, beurzen, slots, stilZetten, muntSleutel, mistMelding, mistNieuw, mistLoop, mistMasker, lucht, spelden, brief };
