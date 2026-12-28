// ════════════════════════════════════════════════════════════════════════════
//  HET MENGPANEEL — alles wat de app laat horen komt hier langs
// ════════════════════════════════════════════════════════════════════════════
// Er waren vier plekken die elk hun eigen geluid maakten, elk op hun eigen
// sterkte en maar één met een uitknop. Nu is er één uitgang met drie kranen:
//
//   spel    de grote momenten, de klassespellen, emotes en eigen bestanden
//   klein   wat je zelf aanraakt: een steen, een munt, een blad papier
//   sfeer   wat blijft klinken: de haard, de regen, een decor
//
// De stand hoort bij het toestel en niet bij de campagne: het tafelscherm mag
// hard, de telefoon ernaast zacht.
const BEWAAR = 'geluid', OUD = 'werkbankStil';
export const KRANEN = ['spel', 'klein', 'sfeer'];
// Hoe hard elke kraan staat als de schuif helemaal open is. De recepten van de
// klassespellen zijn zacht geschreven, vandaar de 2.
const STERK = { spel: 2, klein: 1.5, sfeer: 2.2 };

let _s = null;
export function stand() {
  if (_s) return _s;
  _s = { aan: true, spel: 1, klein: .7, sfeer: 1 };
  try {
    const w = JSON.parse(localStorage.getItem(BEWAAR) || 'null');
    // Wie de klassespellen al had uitgezet, houdt het stil.
    if (!w && localStorage.getItem(OUD) === '1') _s.aan = false;
    if (w) { _s.aan = w.aan !== false; for (const k of KRANEN) if (w[k] >= 0 && w[k] <= 1) _s[k] = +w[k]; }
  } catch { /* privévenster: dan alleen voor nu */ }
  return _s;
}
const _hoorders = new Set();
export const opWijzig = (fn) => { _hoorders.add(fn); };
export function zet(deel) {
  Object.assign(stand(), deel);
  try { localStorage.setItem(BEWAAR, JSON.stringify(_s)); } catch { /* idem */ }
  for (const k of KRANEN) if (_kraan[k]) _kraan[k].gain.value = sterkte(k) * STERK[k];
  _hoorders.forEach(fn => fn(_s));
}
/** Hoe ver een kraan openstaat, van 0 tot 1. Uit is uit, ook als de schuif openstaat. */
export const sterkte = (k = 'spel') => stand().aan ? stand()[k] ?? 0 : 0;
export const isStil = () => !stand().aan;
export const zetStil = (stil) => zet({ aan: !stil });

// ── De uitgang ──────────────────────────────────────────────────────────────
// Eén begrenzer achter alles: tien dingen die door elkaar naklinken mogen niet
// gaan kraken, en een klap duwt de sfeer vanzelf even naar achteren.
let _c = null;
const _kraan = {};
export function context() {
  if (_c) return _c;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  // Een iPhone zet muziek uit een andere app stil zodra een pagina geluid maakt.
  // Op je eigen telefoon mag dat niet: daar klinken wij erbij.
  try { if (navigator.audioSession && !window._isDisplayMode) navigator.audioSession.type = 'ambient'; } catch { /* dan niet */ }
  _c = new C();
  const b = _c.createDynamicsCompressor();
  b.threshold.value = -14; b.ratio.value = 6; b.attack.value = .002; b.connect(_c.destination);
  for (const k of KRANEN) { const g = _c.createGain(); g.gain.value = sterkte(k) * STERK[k]; g.connect(b); _kraan[k] = g; }
  return _c;
}
/** De kraan zelf, voor wie zijn eigen knopen aansluit. */
export const kraan = (k = 'spel') => { context(); return _kraan[k]; };

/** Roep dit aan bij een tik: een telefoon laat pas geluid door na een aanraking. */
export function wek() {
  try { const c = context(); return !c || c.state === 'running' ? null : c.resume().catch(() => {}); } catch { return null; }
}
/** Speel een recept. Mag de browser nog niet, dan vervalt hij in plaats van later alsnog te komen. */
export function speel(recept, wat = {}, k = 'spel') {
  if (!recept || !sterkte(k)) return false;
  const doe = () => { try { recept(_c, _kraan[k], wat); } catch { /* stil is ook een uitkomst */ } };
  const wacht = wek(), toen = performance.now();
  if (!_c) return false;
  if (!wacht) doe(); else wacht.then(() => { if (_c.state === 'running' && performance.now() - toen < 250) doe(); });
  return true;
}
/** Een geluidsbestand (een id, of een volledig adres). Geeft het element terug, of null als het hier stil hoort te zijn. */
export function bestand(id, { kraan: k = 'spel', vol = .85, mis = null } = {}) {
  if (!id || STIL.test(id) || !sterkte(k)) return null;
  try {
    const a = new Audio(String(id).includes('/') ? id : `/api/files/${id}`);
    a.volume = Math.min(1, vol * sterkte(k));
    if (mis) a.addEventListener('error', mis, { once: true });
    a.play().catch(() => {});
    return a;
  } catch { return null; }
}
// Waar een bestand kan staan, kan een DM ook "stil" kiezen: dan klinkt er niets,
// ook de gemaakte klank niet.
const STIL = /(^|\/)stil(\?|$)/;
/**
 * Een eigen bestand wint van de gemaakte klank. Is er geen, of is het bestand
 * intussen weggegooid, dan klinkt `anders`.
 */
export function eigen(id, anders, opties = {}) {
  if (!id) { anders?.(); return; }
  bestand(id, { ...opties, mis: () => anders?.() });
}

if (typeof window !== 'undefined') window._geluidBestand = bestand;
if (typeof document !== 'undefined') {
  // De eerste aanraking zet de uitgang open, waar je ook tikt. Ook daarna: een
  // telefoongesprek zet hem op een iPhone weer dicht.
  document.addEventListener('pointerdown', () => { if (sterkte('spel') || sterkte('klein') || sterkte('sfeer')) wek(); }, { capture: true, passive: true });
}
