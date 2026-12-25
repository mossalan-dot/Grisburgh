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
  if (hp != null) {
    const v  = verloop(hpSleutel(charId), hp);
    const vp = verloop(`${hpSleutel(charId)}:pct`, pct);
    if (!stil && vp) _speel(el.querySelector('.player-dash-hp-bar'),
      [{ width: `${vp.van}%` }, { width: `${pct}%` }], { duration: DUUR, easing: 'cubic-bezier(.2,.7,.3,1)' }, vp.t);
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
// Een vrij slot is een brandende kaars. Afvinken dooft hem (met een sliert
// rook), een rust steekt ze weer aan — na elkaar, zoals je een rij kaarsen
// aansteekt.
function slots(zone, { charId, lvl, used }) {
  if (!zone || !charId) return;
  const v = verloop(`slot:${charId}:${lvl}`, used, DUUR + 600);
  if (!v || _stil()) return;
  const [a, b] = [Math.min(v.van, used), Math.max(v.van, used)];
  const klasse = used > v.van ? 'sb-slot-dot--dooft' : 'sb-slot-dot--ontvlamt';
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
// Een dienst erbij is een regel hier.
export const DIENST_LUCHT = {
  herberg: 'haard',
};

function lucht(sectie) {
  const sfeer = DIENST_LUCHT[sectie];
  const er = document.getElementById('dienst-lucht');
  if (er?.dataset.sfeer === sfeer) return;
  er?.remove();
  if (!sfeer || _stil()) return;
  const el = document.createElement('div');
  el.id = 'dienst-lucht';
  el.dataset.sfeer = sfeer;
  el.className = `dienst-lucht sfeer--${sfeer}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<i class="dienst-gloed"></i><i class="dienst-gloed dienst-gloed--twee"></i>${
    window._emberHtml?.(sfeer, innerWidth < 700 ? 12 : 28) || ''}`;
  // Vooraan in de body: zelfde z-index als `#app`, dus hij ligt er net achter.
  document.body.prepend(el);
}

if (globalThis.window) window._leven = { blad, beurzen, slots, stilZetten, muntSleutel, mistMelding, mistNieuw, mistLoop, mistMasker, lucht };
