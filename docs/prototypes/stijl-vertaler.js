// De vertaler: leest een stylesheet en zet elke kleur om naar een stijl, op wat hij doet
// (tekst, vlak, rand, schaduw). Perkament is de bron en blijft dus letterlijk zoals hij is.
const STIJL = {
  perkament: { naam: 'Perkament' },
  noir:   { naam: 'Noir', donker: 1, h: 60, k: .06, accent: [.6, .2, 25], rest: .3, hoek: 0, kop: 'Oswald', tekst: 'Crimson Text', oud: 'Special Elite', plaat: 'grayscale(1) contrast(1.12)' },
  scifi:  { naam: 'Sci-fi', donker: 1, h: 225, k: .75, accent: [.8, .13, 195], rest: 1.05, hoek: .3, kop: 'Chakra Petch', tekst: 'Exo 2', oud: 'Exo 2', plaat: 'saturate(.75) hue-rotate(-8deg) contrast(1.06)' },
  gothic: { naam: 'Gothic horror', donker: 1, h: 350, k: .55, accent: [.62, .17, 20], rest: .8, hoek: .4, kop: 'Grenze Gotisch', tekst: 'EB Garamond', oud: 'IM Fell English', maat: 1.12, plaat: 'saturate(.6) contrast(1.1) brightness(.92)' },
  steam:  { naam: 'Steampunk', h: 78, k: 1.05, dL: -.075, accent: [.56, .12, 52], rest: .75, hoek: .6, kop: 'Playfair Display SC', tekst: 'Lora', oud: 'Lora', plaat: 'sepia(.35) contrast(1.05)' },
  grieks: { naam: 'Mythisch Grieks', h: 250, k: .22, accent: [.5, .13, 250], rest: 1, hoek: .5, kop: 'Marcellus', tekst: 'Gelasio', oud: 'Gelasio', plaat: 'none' },
};
const lin = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), gam = (v) => (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
function naarLch(r, g, b) {
  [r, g, b] = [r, g, b].map(v => lin(v / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function naarRgb(L, C, H) {
  for (let i = 0; i < 14; i++, C *= .85) {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const uit = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (uit.every(v => v > -.002 && v < 1.002) || i === 13) return uit.map(v => Math.round(255 * gam(Math.max(0, Math.min(1, v)))));
  }
}
const KLEM = (v, a, b) => Math.max(a, Math.min(b, v));
const warm = (C, H) => C < .025 || (H > 38 && H < 112), goud = (L, C, H) => H > 55 && H < 105 && C > .095 && L > .48 && L < .9;
/** Eén kleur. rol: tekst, vlak, rand, schaduw of los (een canvas: niets omkeren). */
function kleur(rgb, S, rol, opAccent) {
  let [L, C, H] = naarLch(...rgb); if (rol === 'vulling') rol = L > .78 ? 'vlak' : 'tekst'; const fel = C > .09, isWarm = warm(C, H), isGoud = goud(L, C, H);
  if (isGoud) {
    const [aL, aC, aH] = S.accent; if (S.donker) L = rol === 'tekst' ? Math.max(.72, aL) : rol === 'vlak' ? KLEM(aL + (L - .68) * .5, .45, .85) : rol === 'schaduw' ? aL : aL * .85; else L = KLEM(L + (aL - .6), .3, .9);
    return naarRgb(L, aC * KLEM(C / .12, .7, 1.1), aH);
  }
  if (isWarm) { C = C * S.k + (S.donker && rol === 'vlak' ? .012 * Math.min(1, S.k * 2) : 0); H = S.h; } else C *= Math.abs(H - 28) < 20 ? Math.max(S.rest, .8) : S.rest;
  if (S.donker) {
    if (rol === 'tekst') L = opAccent && L < .5 ? .17 : isWarm ? (L < .6 ? KLEM(.96 - (L - .2) * .62, .72, .96) : Math.max(L, .76)) : Math.max(L < .6 ? .74 : L, .74);
    if (rol === 'vlak') { L = isWarm ? (L > .5 ? .175 + (1 - L) * .3 : .11 + L * .28) : fel ? KLEM(L, .42, .62) : L > .62 ? .29 : KLEM(L, .22, .5); if (isWarm) C = Math.min(C, .045 * Math.max(.4, S.k)); }
    if (rol === 'rand') L = isWarm ? KLEM(.34 + (L > .5 ? (1 - L) * .25 : L * .2), .3, .48) : KLEM(L, .45, .7);
    if (rol === 'schaduw') L = isWarm ? L * .35 : L;
  } else if (rol !== 'los') L = KLEM(L + (rol === 'tekst' && L > .42 && L < .68 ? -.1 : L > .55 ? (S.dL || 0) : 0), 0, 1);
  return naarRgb(L, C, H);
}
const RE = /url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+(?:\s*[,/]\s*[\d.]+%?)?\s*\)|\b(?:white|black)\b/g;
function lees(k) {
  if (k === 'white') return [255, 255, 255, null]; if (k === 'black') return [0, 0, 0, null];
  if (k[0] === '#') { let x = k.slice(1); if (x.length < 5) x = [...x].map(c => c + c).join(''); if (x.length !== 6 && x.length !== 8) return null; const n = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); return [...n, x.length === 8 ? parseInt(x.slice(6), 16) / 255 : null]; }
  const n = k.match(/[\d.]+%?/g); return [+n[0], +n[1], +n[2], n[3] ?? null];
}
const zet = (tekst, S, rol, opAccent) => tekst.replace(RE, k => { if (k.startsWith('url')) return k; const c = lees(k); if (!c) return k; const u = kleur(c.slice(0, 3), S, rol, opAccent); return c[3] === null ? `rgb(${u.join(',')})` : `rgba(${u.join(',')},${c[3]})`; });
const letters = (t, S) => t.replace(/Cinzel/g, S.kop).replace(/Crimson Text/g, S.tekst).replace(/IM Fell English/g, S.oud);
function rolVan(p) {
  if (/shadow|filter/.test(p)) return 'schaduw'; if (/^background|^mask/.test(p)) return 'vlak'; if (/border|outline|stroke|column-rule|scrollbar/.test(p)) return 'rand'; if (p === 'fill') return 'vulling'; if (/^(color|caret-color|text-decoration|-webkit-text)/.test(p)) return 'tekst';
  if (p.startsWith('--')) return /ink|text|letter/.test(p) ? 'tekst' : /bg|vlak|room-e|papier|leer/.test(p) ? 'vlak' : /border|lijn|rand/.test(p) ? 'rand' : /gold/.test(p) ? 'tekst' : 'los'; return 'los';
}
/** De hele stylesheet, blok voor blok. */
function vertaal(css, naam) {
  const S = STIJL[naam]; if (!S || !S.kop) return css;
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // Eerst: welke selectors hebben een accentkleur als vlak? Wat daarin staat houdt donkere letters.
  const splits = (b) => b.split(/;(?![^(]*\))/), isAccent = (regels) => ((regels.find(r => /^\s*background(-color|-image)?\s*:/.test(r)) || '').match(RE) || []).some(k => { const c = !k.startsWith('url') && lees(k); return c && (c[3] === null || parseFloat(c[3]) > .6) && goud(...naarLch(c[0], c[1], c[2])); });
  const vlakken = new Set(), blokken = /([^{}]*)\{([^{}]*)\}/g;
  for (const [, sel, blok] of css.matchAll(blokken)) if (isAccent(splits(blok))) for (const k of sel.split(',')) vlakken.add(k.trim());
  return css.replace(blokken, (heel, sel, blok) => {
    const regels = splits(blok), zelf = isAccent(regels), opAccent = zelf || sel.split(',').some(k => { const d = k.trim().split(/\s+/); return d.some((_, i) => i && vlakken.has(d.slice(0, i).join(' '))); });
    if (zelf && S.donker && !regels.some(r => /^\s*color\s*:/.test(r)) && !/::(before|after)|:hover/.test(sel)) regels.push('color:#2a1a08');
    return sel + '{' + regels.map(r => {
      const i = r.indexOf(':'); if (i < 0) return r; const p = r.slice(0, i).trim().toLowerCase(); let v = r.slice(i + 1);
      if (/font/.test(p)) v = letters(v, S);
      if (/radius/.test(p)) v = v.replace(/([\d.]+)px/g, (_, n) => `${Math.round(n * S.hoek * 10) / 10}px`);
      if (/^--[a-z]$/.test(p)) return r;
      return r.slice(0, i + 1) + zet(v, S, rolVan(p), opAccent);
    }).join(';') + '}';
  });
}
if (typeof module !== 'undefined') module.exports = { STIJL, vertaal, kleur, zet, letters, naarLch };
