// ── Stijlen per campagne ─────────────────────────────────────────────────────
//
// De app is in perkament geschreven en blijft dat ook. Een andere stijl is geen tweede
// stylesheet maar een vertaling van dezelfde: elke kleur wordt omgezet op grond van wat
// hij dóét (tekst, vlak, rand, schaduw). Warm bruin wordt de grondkleur van de stijl, goud
// het accent, en rood, groen en blauw houden hun betekenis. Wat we later bouwen doet dus
// vanzelf mee, en in een campagne op perkament draait hier geen regel van.
//
// Dit bestand draait op twee plekken: de server vertaalt er `theme.css` en het printblad
// mee, en `stijl-scherm.js` gebruikt het in de browser voor kleuren die JavaScript zelf zet.
// Een nieuwe stijl is een regel in STIJL.
(function (thuis) {
const STIJL = {
  noir: {
    naam: 'Noir', woord: 'Rook, regen en \u00e9\u00e9n rode lamp',
    donker: 1, h: 60, k: .06, accent: [.6, .2, 25], rest: .3, hoek: 0,
    kop: 'Oswald', tekst: 'Crimson Text', oud: 'Special Elite', lettersVan: 'Oswald:wght@400;500;600;700',
    plaat: 'grayscale(1) contrast(1.12)', grijs: 1, veld: '#1d1b1a', balk: '#151413',
    papier: { accent: [.5, .19, 25], k: .1, rest: .5 },
    iconen: { feather: 'keyboard', 'scroll-text': 'file-text', castle: 'building-2', backpack: 'briefcase', beer: 'martini', coins: 'banknote', compass: 'fingerprint' },
    extra: `body{background:radial-gradient(90% 70% at 70% 0,#33302e,#0d0c0c 70%) fixed!important}
[style*="background-image"],[style*="background:url"],.vd-deur-beeld,body.herberg-actief{background-blend-mode:luminosity!important;background-color:#222!important}
.player-dash-avatar{filter:grayscale(1) contrast(1.12)!important}`,
  },
  scifi: {
    naam: 'Sci-fi', woord: 'Een koud scherm aan boord van een schip',
    donker: 1, h: 225, k: .75, accent: [.8, .13, 195], rest: 1.05, hoek: .3,
    kop: 'Chakra Petch', tekst: 'Exo 2', oud: 'Exo 2', lettersVan: 'Chakra+Petch:wght@400;600;700&family=Exo+2:ital,wght@0,400;0,600;0,700;1,400',
    plaat: 'saturate(.75) hue-rotate(-8deg) contrast(1.06)', veld: '#0b1c27', balk: '#071219',
    papier: { accent: [.52, .1, 215], k: .3, rest: 1 },
    iconen: { feather: 'square-terminal', 'scroll-text': 'file-code', castle: 'satellite', backpack: 'hard-drive', beer: 'cup-soda', coins: 'credit-card', compass: 'radar', mail: 'podcast' },
    extra: `body{background:repeating-linear-gradient(0deg,rgba(120,230,255,.035) 0 1px,transparent 1px 4px),radial-gradient(100% 80% at 50% 0,#0e2b3a,#050d14 75%) fixed!important}`,
  },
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
  let [L, C, H] = naarLch(...rgb); if (rol === 'vulling') rol = L > .78 ? 'vlak' : 'tekst'; const fel = C > .09, isWarm = warm(C, H), isAcc = !S.vlakGoud && (S.alGoud && rol === 'vlak' && isWarm || goud(L, C, H));
  if (isAcc) {
    const [aL, aC, aH] = S.accent; if (S.donker) L = rol === 'tekst' ? Math.max(.72, aL) : rol === 'vlak' ? KLEM(aL + (L - .68) * .5, .45, .85) : rol === 'schaduw' ? aL : rol === 'rand' ? aL * .85 : Math.max(aL * .85, .66); else L = KLEM(L + (aL - .6), .3, .9);
    return naarRgb(L, aC * KLEM(C / .12, .7, 1.1), aH);
  }
  if (isWarm) { C = C * S.k + (S.donker && rol === 'vlak' ? .012 * Math.min(1, S.k * 2) : 0); H = S.h; } else C *= Math.abs(H - 28) < 20 ? Math.max(S.rest, .8) : S.rest;
  // Een eigen variabele kan straks alles zijn: letter, lijn of vlak. Uit het midden naar licht,
  // want dan leest hij als letter op een donker vlak en ook nog als lijn.
  if (rol === 'eigen') return naarRgb(S.donker && L > .3 && L < .66 ? .66 : L, C, H);
  if (S.donker) {
    if (rol === 'tekst') L = opAccent && (L < .5 || S.accent[0] > .7) ? .17 : isWarm ? (L < .6 ? KLEM(.96 - (L - .2) * .62, .72, .96) : Math.max(L, .76)) : Math.max(L < .6 ? .74 : L, .74);
    if (rol === 'vlak') { L = isWarm ? (L > .5 ? .175 + (1 - L) * .3 : .11 + L * .28) : fel ? (L < .45 ? KLEM(L, .3, .45) : L > .75 ? .36 : KLEM(L, .42, .62)) : L > .62 ? .29 : KLEM(L, .22, .5); if (isWarm) C = Math.min(C, .045 * Math.max(.4, S.k)); }
    if (rol === 'rand') L = isWarm ? KLEM(.34 + (L > .5 ? (1 - L) * .25 : L * .2), .3, .48) : KLEM(L, .45, .7);
    if (rol === 'schaduw') L = isWarm ? L * .35 : L;
  } else if (rol !== 'los') L = KLEM(L + (rol === 'tekst' && L > .42 && L < .68 ? -.1 : L > .55 ? (S.dL || 0) : 0), 0, 1);
  return naarRgb(L, C, H);
}
const RE = /url\("[^"]*"\)|url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+(?:\s*[,/]\s*[\d.]+%?)?\s*\)|\b(?:white|black)\b/g;
function lees(k) {
  if (k === 'white') return [255, 255, 255, null]; if (k === 'black') return [0, 0, 0, null];
  if (k[0] === '#') { let x = k.slice(1); if (x.length < 5) x = [...x].map(c => c + c).join(''); if (x.length !== 6 && x.length !== 8) return null; const n = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); return [...n, x.length === 8 ? parseInt(x.slice(6), 16) / 255 : null]; }
  const n = k.match(/[\d.]+%?/g); return [+n[0], +n[1], +n[2], n[3] ?? null];
}
// Een ingebakken svg in een `url(…)` schrijft zijn kleuren als `%23rrggbb`.
const inUrl = (u, S) => (u.includes('svg') ? u.replace(/%23([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (_, h) => '%23' + kleur(lees('#' + h).slice(0, 3), S, 'los').map(v => v.toString(16).padStart(2, '0')).join('')) : u);
const zet = (tekst, S, rol, opAccent) => tekst.replace(RE, k => { if (k.startsWith('url')) return inUrl(k, S); const c = lees(k); if (!c || S.klaar?.(k, c)) return k; const u = kleur(c.slice(0, 3), S, rol, opAccent); return c[3] === null ? `rgb(${u.join(',')})` : `rgba(${u.join(',')},${c[3]})`; });
const letters = (t, S) => t.replace(/Cinzel/g, S.kop).replace(/Crimson Text/g, S.tekst).replace(/IM Fell English/g, S.oud);
function rolVan(p) {
  if (/shadow|filter/.test(p)) return 'schaduw'; if (/^background|^mask/.test(p)) return 'vlak'; if (/border|outline|stroke|column-rule|scrollbar/.test(p)) return 'rand'; if (p === 'fill') return 'vulling'; if (/^(color|caret-color|text-decoration|-webkit-text)/.test(p)) return 'tekst';
  if (p.startsWith('--')) return /vel$|diep|verf/.test(p) ? 'los' : /ink|text|letter/.test(p) ? 'tekst' : /bg|vlak|room-e|papier|leer/.test(p) ? 'vlak' : /border|lijn|rand/.test(p) ? 'rand' : /gold/.test(p) ? 'tekst' : 'eigen'; return 'los';
}
/** Eén regel opmaak (`eigenschap: waarde`). `--a` t/m `--z` zijn hulpgetallen, geen kleuren. */
function regel(r, S, opAccent) {
  const i = r.indexOf(':'); if (i < 0) return r;
  const p = r.slice(0, i).trim().toLowerCase(); let v = r.slice(i + 1);
  if (/^--[a-z]$/.test(p)) return r;
  // `--bc: 90,60,20` wordt gebruikt als `rgba(var(--bc), .4)`, dus de vorm moet blijven.
  if (p.startsWith('--') && /^\s*\d+\s*,\s*\d+\s*,\s*\d+\s*$/.test(v)) return r.slice(0, i + 1) + kleur(v.split(',').map(Number), S, 'eigen').join(',');
  if (/font/.test(p)) v = letters(v, S);
  if (/radius/.test(p)) v = v.replace(/([\d.]+)px/g, (_, n) => `${Math.round(n * S.hoek * 10) / 10}px`);
  return r.slice(0, i + 1) + zet(v, S, rolVan(p), opAccent);
}
// De kleuren van het vlak zelf, zonder wat er half doorheen schijnt.
const vlakVan = (regels) => ((regels.find(r => /^\s*background(-color|-image)?\s*:/.test(r)) || '').replace(/color-mix\((?:[^()]|\([^()]*\))*transparent\s*\)/g, '').match(RE) || []).filter(k => !k.startsWith('url')).map(lees).filter(Boolean);
const dekt = (c) => c[3] === null || parseFloat(c[3]) > .6;
const isGoud = (c) => goud(...naarLch(c[0], c[1], c[2]));
// Een verloop van goud naar crème of bruin is als geheel een gouden knop, dus dan gaat elke stap mee.
const isAccent = (regels) => { const v = vlakVan(regels); return v.some(isGoud) && v.every(c => dekt(c) && warm(...naarLch(c[0], c[1], c[2]).slice(1))); };
/** Een eigen, dicht vlak dat geen accent is: dan telt een gouden ouder niet meer. */
const eigenVlak = (regels) => !isAccent(regels) && vlakVan(regels).some(dekt);
// Wat echt papier is blijft licht, ook in een donkere stijl: een brief, een foto op het prikbord.
const PAPIER = ['.parchment-block', '.perk-blad', '.pk-foto', '.pk-brief', '.pk-label', '.quest-card', '.brief-cinematic-letter', '.display-tekst-vel'];
const isPapier = (sel) => /\.(parchment-|perk-|parch-|knip-|quest-|briefje|mb-(open|titel|tekst|regel|gever|loon|stap|stempel)|pk-(foto|brief|label|naam|tekst|beeld|plak)|brief-cinematic-letter|display-tekst-(vel|body|kop))/.test(sel);
// Grote vlakken in een goudtint die geen accent zijn: het kurk van het prikbord.
const GROOT = /\.rel-canvas-wrap/;
/** Komma's tussen selectors, niet die binnen `:is(…)`. */
function selectors(s) { const uit = ['']; let d = 0; for (const c of s) { if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ',' && !d) uit.push(''); else uit[uit.length - 1] += c; } return uit; }
const splits = (b) => b.split(/;(?![^(]*\))/);
/** Wat in een `style=""` staat. */
const stijlAttr = (t, S) => { const r = splits(t); return r.map(x => regel(x, isAccent(r) ? { ...S, alGoud: 1 } : S, isAccent(r))).join(';'); };
/** De hele stylesheet, blok voor blok. */
function vertaal(css, S) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // Eerst: welke selectors hebben een accentkleur als vlak? Wat daarin staat houdt donkere letters.
  const vlakken = new Set(), blokken = /([^{}]*)\{([^{}]*)\}/g;
  for (const [, sel, blok] of css.matchAll(blokken)) if (isAccent(splits(blok))) for (const k of sel.split(',')) vlakken.add(k.trim());
  const P = papier(S), G = { ...S, vlakGoud: 1 };
  const om = (sel, blok, T) => {
    const regels = splits(blok), zelf = isAccent(regels);
    const opAccent = zelf || !eigenVlak(regels) && selectors(sel).some(k => { const d = k.trim().split(/\s+/); return d.some((_, i) => i && vlakken.has(d.slice(0, i).join(' '))); });
    // Een accentvlak zonder eigen letterkleur erft anders lichte letters.
    if (zelf && T.donker && !T.vlakGoud && !regels.some(r => /^\s*color\s*:/.test(r)) && !/::(before|after)|:hover/.test(sel)) regels.push('color:#2a1a08');
    // En papier in een donkere stijl erft ze ook.
    if (S.donker && T === P && regels.some(r => /^\s*background/.test(r)) && !regels.some(r => /^\s*color\s*:/.test(r)) && !/::/.test(sel)) regels.push('color:#2a1a08');
    return sel + '{' + regels.map(r => regel(r, zelf ? { ...T, alGoud: 1 } : T, opAccent)).join(';') + '}';
  };
  return css.replace(blokken, (heel, sel, blok) => {
    if (sel.includes('.stijl-staal')) return heel;   // een staaltje toont de kleuren van zijn eigen stijl
    if (GROOT.test(sel)) return om(sel, blok, G);
    if (!S.donker || sel.trim()[0] === '@' || !isPapier(sel)) return om(sel, blok, S);
    const l = selectors(sel), wel = l.filter(isPapier), niet = l.filter(k => !isPapier(k));
    return om(wel.join(','), blok, P) + (niet.length ? om(niet.join(','), blok, S) : '');
  });
}

/** Papier is licht, ook in een donkere stijl: niemand drukt een zwart vel af. */
const papier = (S) => ({ ...S, donker: 0, ...S.papier });
const FONTS = /https:\/\/fonts\.googleapis\.com\/css2\?family=/;
const metLetters = (html, S) => html.replace(new RegExp(FONTS.source, 'g'), (u) => `${u}${S.lettersVan}&family=`);
/** Een losse pagina om af te drukken: het blad van een personage, het campagneboek. */
function drukwerk(html, naam) {
  const S = Object.hasOwn(STIJL, naam || '') && papier(STIJL[naam]); if (!S) return html;
  return metLetters(html, S)
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => `<style>${vertaal(css, S)}</style>`)
    .replace(/ style="([^"]*)"/g, (_, t) => ` style="${stijlAttr(t, S)}"`);
}
const uit = { STIJL, PAPIER, vertaal, kleur, zet, letters, lees, regel, stijlAttr, naarLch, papier, metLetters, drukwerk };
if (typeof module !== 'undefined' && module.exports) module.exports = uit; else thuis._stijlen = uit;
})(typeof window !== 'undefined' ? window : globalThis);
