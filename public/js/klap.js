// ════════════════════════════════════════════════════════════════════════════
//  KLAPPEN — wat je op het gevechtscanvas ziet als iemand geraakt wordt
// ════════════════════════════════════════════════════════════════════════════
// Er zweefde al een getal en de token kleurde heel even rood. Verder stond hij
// stil, en een verslagen monster verdween op slag: juist de laatste klap zag je
// nooit. Dit bestand zegt eerst **wat er gebeurde** (`gebeurtenissen`, door twee
// standen van het gevecht te vergelijken) en tekent dat daarna.
//
// **De tijd is de enige toestand.** Elke gebeurtenis draagt zijn `t0`, en waar
// een splinter of een wankelende token is volgt daaruit. Het canvas tekent elk
// beeld opnieuw, dus er valt niets bij te houden en niets op te ruimen.
//
// **Geen verzonnen getallen.** Van een vijand krijgt een speler (en de tafel)
// een verhouding op tienden, geen HP. Daar kwam eerst toch een cijfer uit rollen
// (de verhouding maal twintig), en dat leest aan tafel als echte schade.
import { inslag } from './dobbel-effect.js?v=2';

const TAU = Math.PI * 2;
const klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const DUUR = { klap: 1.6, genees: 1.8, schild: 0.9, val: 1.5 };

// Deel dat eraf ging → hoe hard het aankomt. Ook een schram moet je zien, en
// vanaf een derde van iemands HP is het vol.
export const ernst = (deel) => klem(0.25 + deel * 2.25);

/**
 * Wat veranderde er tussen twee standen? `frac(c)` geeft de verhouding HP.
 * `gezien` (Map id → nummer) onthoudt welke melding van de server al getoond is,
 * zodat hetzelfde gevecht opnieuw openen geen oude klap afspeelt.
 */
export function gebeurtenissen(oud, nieuw, frac, gezien) {
  const uit = [];
  for (const c of nieuw?.combatants || []) {
    const vers = !!c.geraakt && c.geraakt.nr !== gezien.get(c.id);
    if (c.geraakt) gezien.set(c.id, c.geraakt.nr);
    const was = (oud?.combatants || []).find(p => p.id === c.id);
    if (!was) continue;
    const exact  = c.hp !== undefined && was.hp !== undefined;
    const delta  = exact ? (c.hp || 0) - (was.hp || 0) : null;
    const deel   = frac(c) - frac(was);
    const schild = (was.tempHp || 0) - (c.tempHp || 0);
    const type   = vers ? c.geraakt.type || null : null;
    const lig    = (x) => (x.hp !== undefined ? (x.hp || 0) <= 0 : frac(x) <= 0);
    // Bij exacte cijfers beslist het getal. Alleen bij een vage deelnemer telt
    // de melding: een klap van 8 op 200 HP verzet zijn balk niet.
    const geraakt = exact ? delta < 0 : (deel < 0 || (vers && deel <= 0));
    const genezen = exact ? delta > 0 : deel > 0;
    if (geraakt) uit.push({ id: c.id, soort: 'klap', delta, deel: Math.abs(deel), type, val: !lig(was) && lig(c) });
    else if (genezen) uit.push({ id: c.id, soort: 'genees', delta, deel, type: null, val: false });
    else if (exact && schild > 0) uit.push({ id: c.id, soort: 'schild', delta: -schild, deel: 0, type, val: false });
  }
  return uit;
}

/**
 * Waar staat een geraakte token? In delen van zijn straal: `uit` is van zijn
 * tegenstander af, `schud` dwars erop, `kantel` in radialen. Hij is binnen een
 * halve seconde terug op zijn plek.
 */
export function deining(t, kracht) {
  if (t < 0 || t > 0.6) return { uit: 0, schud: 0, kantel: 0 };
  const f = t / 0.6;
  return {
    uit:    kracht * 0.42 * Math.sin(Math.PI * Math.pow(f, 0.42)) * (1 - f * 0.4),
    schud:  kracht * 0.10 * Math.sin(t * 62) * Math.exp(-t * 7),
    kantel: kracht * 0.20 * Math.sin(Math.PI * Math.pow(f, 0.5)) * (1 - f),
  };
}

// ── De balk die naijlt ──────────────────────────────────────────────────────
// Het stuk dat eraf ging blijft een tel licht staan en loopt dan leeg: zo zie je
// hoe groot de hap was, ook zonder getal.
const _balk = new Map();      // id → { pct, van, t0 }
export function naijl(id, pct, nu) {
  const b = _balk.get(id);
  if (!b) { _balk.set(id, { pct, van: pct, t0: -1e9 }); return pct; }
  const staat = _balkStand(b, nu);
  if (pct !== b.pct) { b.van = staat; b.pct = pct; b.t0 = nu; }
  return _balkStand(b, nu);
}
function _balkStand(b, nu) {
  const wacht = b.pct < b.van ? 280 : 0;          // een hap blijft even staan
  const f = klem((nu - b.t0 - wacht) / 620);
  return b.van + (b.pct - b.van) * (1 - (1 - f) ** 3);
}
export function balkOpruimen(ids) { for (const id of _balk.keys()) if (!ids.has(id)) _balk.delete(id); }

// ── Tekenen ─────────────────────────────────────────────────────────────────
const toeval = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// Splinters: ze vliegen de kant op waar de klap heen ging en vallen dan.
function splinters(c, x, y, r, t, e) {
  const n = Math.round(8 + e.kracht * 20), richt = Math.atan2(e.ry, e.rx);
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const duur = 0.45 + toeval(i, 1) * 0.5, f = t / duur;
    if (f >= 1) continue;
    const h = richt + (toeval(i, 2) - 0.5) * 2.5, v = r * (1.1 + toeval(i, 3) * 2.2) * (0.55 + e.kracht * 0.6);
    const op = (g) => [x + Math.cos(h) * (r * 0.35 + v * (1 - (1 - g) ** 2)), y + Math.sin(h) * (r * 0.35 + v * (1 - (1 - g) ** 2)) + r * 1.5 * g * g];
    const a = op(Math.max(0, f - 0.09)), b = op(f);
    c.strokeStyle = `rgba(${i % 3 ? '222,58,28' : '255,226,168'},${1 - f})`;
    c.lineWidth = r * (0.035 + toeval(i, 4) * 0.05) * (1 - f * 0.6);
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  }
  // Eén haal dwars over de token: daar kwam hij binnen.
  const g = t / 0.26;
  if (g < 1) {
    const dw = richt + Math.PI / 2 + 0.5, l = r * (0.7 + e.kracht * 0.55);
    const p = (u) => [x + Math.cos(dw) * l * u, y + Math.sin(dw) * l * u];
    c.strokeStyle = `rgba(255,244,214,${1 - g * g})`; c.lineWidth = r * 0.14 * (1 - g) * (0.6 + e.kracht);
    c.beginPath(); c.moveTo(...p(-1)); c.quadraticCurveTo(x + Math.cos(richt) * r * 0.3, y + Math.sin(richt) * r * 0.3, ...p(-1 + 2 * klem(g * 2.2))); c.stroke();
  }
}
function licht(c, x, y, r, t) {
  const f = t / DUUR.genees;
  // Gewoon eroverheen en niet optellend: op het lichte veld werd dat meteen wit.
  const g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 1.55);
  g.addColorStop(0, `rgba(255,206,84,${0.55 * Math.sin(Math.PI * Math.sqrt(f))})`); g.addColorStop(1, 'rgba(120,220,110,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.55, 0, TAU); c.fill();
  for (let i = 0; i < 22; i++) {
    const q = (f * 1.5 - toeval(i, 1) * 0.5);
    if (q <= 0 || q >= 1) continue;
    const X = x + (toeval(i, 2) - 0.5) * r * 2.2 + Math.sin(q * 6 + i) * r * 0.1, Y = y + r * (0.9 - q * 2.3);
    c.fillStyle = `rgba(${i % 2 ? '246,196,66' : '92,196,86'},${Math.sin(Math.PI * q)})`;
    c.beginPath(); c.arc(X, Y, r * (0.03 + toeval(i, 3) * 0.045), 0, TAU); c.fill();
  }
}
function schild(c, x, y, r, t) {
  const f = t / DUUR.schild;
  c.strokeStyle = `rgba(130,190,255,${1 - f})`; c.lineWidth = r * 0.12 * (1 - f) + 1;
  for (let i = 0; i < 6; i++) { const h = i * TAU / 6 + 0.1; c.beginPath(); c.arc(x, y, r * (1.08 + f * 0.35), h, h + TAU / 6 - 0.2); c.stroke(); }
  c.fillStyle = `rgba(120,180,255,${0.3 * (1 - f)})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function as(c, x, y, r, t) {
  for (let i = 0; i < 46; i++) {
    const f = (t - 0.35 - toeval(i, 1) * 0.45) / 0.75;
    if (f <= 0 || f >= 1) continue;
    const h = toeval(i, 2) * TAU, l = Math.sqrt(toeval(i, 3)) * r;
    c.fillStyle = `rgba(${i % 4 ? '92,82,72' : '236,140,60'},${(1 - f) * 0.9})`;
    c.beginPath(); c.arc(x + Math.cos(h) * l + Math.sin(f * 4 + i) * r * 0.16, y + Math.sin(h) * l - f * r * 1.3, r * (0.025 + toeval(i, 4) * 0.05), 0, TAU); c.fill();
  }
}

/** Alles rond de token, bovenop het veld. `t` in seconden sinds de klap. */
export function teken(c, e, x, y, r, t) {
  if (t > Math.max(DUUR[e.soort], e.val ? DUUR.val : 0)) return;
  const zet = (doe, tot) => { if (t < tot) { c.save(); doe(c, x, y, r, t, e); c.restore(); } };
  if (e.soort === 'klap') {
    if (e.type) inslag(e.type, c, x, y, r * 0.62, t);
    zet(splinters, 1);
    if (e.val) zet(as, DUUR.val + 0.1);
  } else if (e.soort === 'genees') zet(licht, DUUR.genees);
  else zet(schild, DUUR.schild);
}
