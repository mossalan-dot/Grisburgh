// ════════════════════════════════════════════════════════════════════════════
//  WAAR DE BARD OP SPEELT: tekening en klank van zijn instrument
// ════════════════════════════════════════════════════════════════════════════
// Elk instrument heeft acht banen naast elkaar (`BAAN`): een snaar, een pijp of
// een bel, en op elke baan drie plekken (`PLEK`): een plek lager klinkt hoger,
// want daar maak je de snaar korter. Daardoor speelt alles hetzelfde, waar je ook
// op tikt, en hoeft het liedboek niet te weten wat het voor zich heeft. Een nieuw
// instrument is een tekening in `TEKEN`, een regel in `INSTRUMENT` en `PLEK`, en
// een plek in lib/liedboek.js.
import { slag, toon, vlaag } from './werkbank-klank.js?v=4';

const reeks = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const BAAN = (i) => 57 + i * 41;
/** De hoogte van de drie plekken op een baan. Een pijp wordt korter, een bel ook. */
export const PLEK = {
  lute:     () => [34, 104, 174],
  lyre:     () => [62, 112, 162],
  panflute: (i) => { const l = 223 - i * 17; return [40, (40 + l) / 2, l]; },
  bells:    (i) => { const s = 1 - i * .058, y = 58 + i * 5; return [y + 14 * s, y + 66 * s, y + 118 * s]; },
};
/** De trede op de toonladder: een plek lager is twee treden hoger. Zelfde som als op de server. */
export const graad = ([snaar, , plek = 0]) => snaar + 2 * plek;
/** Welke baan en plek het dichtst bij een punt in de tekening liggen, of null ernaast. */
export function raakpunt(soort, x, y) {
  const i = Math.round((x - BAAN(0)) / 41); if (i < 0 || i > 7) return null;
  const p = (PLEK[soort] || PLEK.lute)(i).map(v => Math.abs(v - y)); return { i, p: p.indexOf(Math.min(...p)) };
}

// ── De klank ─────────────────────────────────────────────────────────────────
// Een getokkelde snaar rekenen we uit (Karplus-Strong): een stootje ruis dat
// rondloopt in een kringetje zo lang als de snaar, en bij elke ronde wat doffer
// wordt. Dat is precies wat een snaar doet, en je hoort het verschil.
const _snaren = new Map();
function _snaar(c, f, dof, duur) {
  const sleutel = `${c.sampleRate}|${Math.round(f)}|${dof}`; if (_snaren.has(sleutel)) return _snaren.get(sleutel);
  const n = Math.max(2, Math.round(c.sampleRate / f)), buf = c.createBuffer(1, Math.round(c.sampleRate * duur), c.sampleRate), d = buf.getChannelData(0), kring = new Float32Array(n);
  let vorig = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; vorig = vorig * dof + r * (1 - dof); kring[i] = vorig; }
  const top = kring.reduce((m, x) => Math.max(m, Math.abs(x)), .01), houd = Math.pow(.001, 1 / (f * duur));
  for (let i = 0, k = 0; i < d.length; i++) { const w = kring[k], v = kring[(k + 1) % n]; d[i] = w / top; kring[k] = (w + v) / 2 * houd; k = (k + 1) % n; }
  _snaren.set(sleutel, buf); return buf;
}
function _tokkel(c, u, { f, op = 0, vol = 1 }, dof, duur, hard) {
  const b = c.createBufferSource(), g = c.createGain(), t = c.currentTime + op;
  b.buffer = _snaar(c, f, dof, duur); g.gain.value = hard * vol; b.connect(g).connect(u); b.start(t);
}
export const INSTRUMENT = {
  lute:     { naam: 'Lute',      f: 196, klink: (c, u, w) => _tokkel(c, u, w, .55, 1.7, .3) },
  lyre:     { naam: 'Lyre',      f: 294, klink: (c, u, w) => { _tokkel(c, u, w, .42, 2.6, .24); toon(c, u, { f: w.f, op: w.op, duur: 1.4, vol: .06 * (w.vol || 1) }); } },
  panflute: { naam: 'Pan Flute', f: 392, klink: (c, u, { f, op = 0, vol = 1 }) => { toon(c, u, { f: f * .985, naar: f, op, in: .05, duur: .75, vol: .16 * vol }); toon(c, u, { f: f * 3, op, in: .06, duur: .4, vol: .014 * vol }); vlaag(c, u, { f: f * 2.1, q: 2.2, op, in: .02, duur: .32, vol: .1 * vol }); } },
  bells:    { naam: 'Bells',     f: 523, klink: (c, u, { f, op = 0, vol = 1 }) => slag(c, u, 'goud', f / 784, .13 * vol, op) },
};
/** Recept voor één noot; `trede` is de plek op de `ladder` van het lied. */
export const noot = (soort, ladder, trede) => { const s = INSTRUMENT[soort] || INSTRUMENT.lute; return { f: s.f * 2 ** (ladder[trede] / 12), klink: s.klink }; };
/** Het slotakkoord: grondtoon, terts en kwint zoals de ladder ze heeft, en het octaaf erboven. */
export const akkoord = (soort, ladder) => (c, u) => {
  const s = INSTRUMENT[soort] || INSTRUMENT.lute;
  const zoek = (...tonen) => tonen.find(t => ladder.includes(t)) ?? 0;
  [0, zoek(4, 3, 5), zoek(7, 8, 6), 12].forEach((t, i) => s.klink(c, u, { f: s.f * 2 ** (t / 12), op: i * .055, vol: .8 }));
  [1, 1.5, 2, 3].forEach((k, i) => toon(c, u, { f: 784 * k, op: .22 + i * .07, duur: 1.1, vol: .035 }));
};

// ── De tekening ──────────────────────────────────────────────────────────────
const baan = (i, inhoud) => `<g class="in-baan" data-i="${i}">${inhoud}</g>`;
/** De plekken liggen bovenop alles, dus ook op de band van een Pan Flute. */
const plekken = (soort) => reeks(8, i => PLEK[soort](i).map((y, p) => `<g class="in-plek" data-i="${i}" data-p="${p}"><circle class="in-stip" cx="${BAAN(i)}" cy="${y.toFixed(1)}" r="4"/><circle class="in-licht" cx="${BAAN(i)}" cy="${y.toFixed(1)}" r="13"/></g>`).join(''));
const snaar = (i, van, tot) => baan(i, `<path class="in-snaar" d="M${BAAN(i)} ${van} Q${BAAN(i)} ${(van + tot) / 2} ${BAAN(i)} ${tot}" stroke-width="${(3.1 - i * .24).toFixed(2)}" data-van="${van}" data-tot="${tot}"/>`);
const TEKEN = {
  lute: () => `<path class="in-hout" d="M-40 262 V96 C-30 26 60 -34 200 -34 S430 26 440 96 V262 Z"/>
    ${reeks(9, i => `<path class="in-nerf" d="M${-14 + i * 53} 262 C${-20 + i * 54} 170 ${-6 + i * 52} 90 ${20 + i * 45} ${Math.round(-30 + (4 - i) ** 2 * 2.7)}"/>`)}
    <circle class="in-gat" cx="200" cy="100" r="58"/>
    ${reeks(6, i => `<ellipse class="in-roos" cx="200" cy="100" rx="52" ry="19" transform="rotate(${i * 30} 200 100)"/>`)}
    ${reeks(12, i => `<circle class="in-roos-punt" cx="${(200 + 47 * Math.cos(i * Math.PI / 6)).toFixed(1)}" cy="${(100 + 47 * Math.sin(i * Math.PI / 6)).toFixed(1)}" r="4.2"/>`)}
    <circle class="in-rand" cx="200" cy="100" r="59"/><circle class="in-rand in-rand--dun" cx="200" cy="100" r="66"/>
    <path class="in-donker" d="M26 214 C60 206 340 206 374 214 L368 232 C340 226 60 226 32 232 Z"/><path class="in-krul" d="M26 214 C8 208 2 222 12 228 M374 214 C392 208 398 222 388 228"/>
    ${reeks(8, i => snaar(i, Math.round(-31 + (i - 3.5) ** 2 * 1.5), 214))}${reeks(8, i => `<circle class="in-pin" cx="${BAAN(i)}" cy="219" r="3.4"/>`)}`,
  lyre: () => `<path class="in-hout" d="M58 206 C14 176 -2 96 28 34 C34 20 22 8 10 14 C4 2 30 -8 44 8 C56 22 44 44 42 66 C36 122 60 172 104 200 Z"/>
    <path class="in-hout" d="M342 206 C386 176 402 96 372 34 C366 20 378 8 390 14 C396 2 370 -8 356 8 C344 22 356 44 358 66 C364 122 340 172 296 200 Z"/>
    <path class="in-messing" d="M22 26 C120 14 280 14 378 26 V40 C280 28 120 28 22 40 Z"/>
    <path class="in-hout" d="M34 196 C120 182 280 182 366 196 C372 232 330 252 200 252 S28 232 34 196 Z"/><path class="in-nerf" d="M44 216 C130 204 270 204 356 216 M62 234 C140 224 260 224 338 234"/>
    <path class="in-krul" d="M176 226 q12 -14 24 0 q12 14 24 0 M150 222 q8 10 16 2 M250 222 q-8 10 -16 2"/>
    ${reeks(8, i => snaar(i, 25 + Math.abs(3.5 - i) * 1.2, 196))}${reeks(8, i => `<circle class="in-pin" cx="${BAAN(i)}" cy="${24 + Math.abs(3.5 - i) * 1.2}" r="5"/><circle class="in-pin" cx="${BAAN(i)}" cy="197" r="3.2"/>`)}`,
  panflute: () => `${reeks(8, i => { const x = BAAN(i), l = 236 - i * 17; return baan(i, `<g class="in-ding"><path class="in-riet" d="M${x - 18.5} 20 V${l} C${x - 18.5} ${l + 9} ${x + 18.5} ${l + 9} ${x + 18.5} ${l} V20 Z"/><path class="in-schaduw" d="M${x + 7} 20 V${l + 5} C${x + 14} ${l + 4} ${x + 18.5} ${l + 3} ${x + 18.5} ${l} V20 Z"/><path class="in-glans" d="M${x - 12} 34 V${l - 8}"/><path class="in-knoop" d="M${x - 18.5} ${l - 40} q18.5 6 37 0"/><ellipse class="in-mond" cx="${x}" cy="20" rx="18.5" ry="6.5"/></g>`); })}
    <g class="in-band"><path d="M34 62 H366 V76 H34 Z"/><path d="M34 118 H326 V129 H34 Z"/>${reeks(8, i => `<path class="in-draad" d="M${BAAN(i) - 16} 78 L${BAAN(i) + 16} 60 M${BAAN(i) - 16} 60 L${BAAN(i) + 16} 78"/>`)}</g>`,
  bells: () => `<path class="in-hout" d="M8 14 C120 6 280 6 392 14 V32 C280 24 120 24 8 32 Z"/><path class="in-nerf" d="M16 22 C120 14 280 14 384 22"/>
    ${reeks(8, i => { const x = BAAN(i), s = 1 - i * .058, h = 132 * s, w = 25 * s, y = 58 + i * 5; return baan(i, `<path class="in-riem" d="M${x} 26 V${y}"/><g class="in-ding in-ding--bel" style="transform-origin:${x}px 30px"><circle class="in-klepel" cx="${x}" cy="${y + h + 5}" r="${6 * s}"/><path class="in-bel" d="M${x - 7} ${y} C${x - 17 * s} ${y + 4} ${x - 13 * s} ${y + h * .62} ${x - w} ${y + h} Q${x} ${y + h + 9} ${x + w} ${y + h} C${x + 13 * s} ${y + h * .62} ${x + 17 * s} ${y + 4} ${x + 7} ${y} Z"/><path class="in-glans" d="M${x - 7 * s} ${y + 14} C${x - 10 * s} ${y + h * .5} ${x - 11 * s} ${y + h * .7} ${x - 15 * s} ${y + h - 5}"/><path class="in-ring" d="M${x - 18 * s} ${y + h * .8} Q${x} ${y + h * .8 + 7} ${x + 18 * s} ${y + h * .8}"/></g>`); })}`,
};
export const instrumentSvg = (soort) => `<svg class="in-svg in-svg--${soort}" viewBox="0 0 400 256" aria-hidden="true">${(TEKEN[soort] || TEKEN.lute)()}${plekken(TEKEN[soort] ? soort : 'lute')}</svg>`;

/** Laat een snaar trillen, een pijp ademen of een bel zwaaien. */
export function tril(svg, i, plek = 0, rustig = false) {
  const g = svg?.querySelector(`.in-baan[data-i="${i}"]`), punt = svg?.querySelector(`.in-plek[data-i="${i}"][data-p="${plek}"]`); if (!g) return;
  for (const el of [g, punt]) { el.classList.remove('is-raak'); void el.getBoundingClientRect(); el.classList.add('is-raak'); clearTimeout(el._weg); el._weg = setTimeout(() => el.classList.remove('is-raak'), 420); }
  if (rustig) return;
  const ding = g.querySelector('.in-ding');
  if (ding) {
    const bel = ding.classList.contains('in-ding--bel');
    ding.animate(bel ? [{ transform: 'none' }, { transform: 'rotate(11deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(4px)' }, { transform: 'none' }], { duration: bel ? 900 : 260, easing: 'ease-out' }); return;
  }
  // De snaar is een kromme; waar je hem raakt zwaait hij uit, en dan dooft het.
  const p = g.querySelector('.in-snaar'), x = BAAN(i), van = +p.dataset.van, tot = +p.dataset.tot, mid = +punt.querySelector('.in-licht').getAttribute('cy'), start = performance.now();
  clearInterval(g._tril);
  g._tril = setInterval(() => {
    const t = (performance.now() - start) / 620, uit = t >= 1 || !p.isConnected ? 0 : 13 * (1 - t) ** 2 * Math.cos(t * 62);
    p.setAttribute('d', `M${x} ${van} Q${(x + uit).toFixed(1)} ${mid} ${x} ${tot}`); if (!uit && t >= 1 || !p.isConnected) clearInterval(g._tril);
  }, 24);
}

// ── De notenbalk ─────────────────────────────────────────────────────────────
/** Het lied op papier. Eén tel is een gevulde noot, twee een open noot, drie een open noot met een punt. */
export function balk(noten, { leeg = '' } = {}) {
  let x = 62; const uit = noten.map((n, i) => {
    const t = graad(n), d = n[1], y = 72 - t * 5, op = t < 4, cx = x; x += 21 + d * 8;
    return `<g class="lb-noot" data-n="${i}" style="transform-origin:${cx}px ${y}px"><path class="lb-stok" d="${op ? `M${cx + 5.6} ${y - 1} V${y - 31}` : `M${cx - 5.6} ${y + 1} V${y + 31}`}"/><ellipse class="lb-kop${d > 1 ? ' lb-kop--open' : ''}" cx="${cx}" cy="${y}" rx="6.6" ry="4.7" transform="rotate(-20 ${cx} ${y})"/>${y <= 22 ? `<path class="lb-lijn lb-lijn--hulp" d="M${cx - 11} 22 H${cx + 11}"/>` : ''}${d > 2 ? `<circle class="lb-punt" cx="${cx + 11}" cy="${y - 2.5}" r="1.8"/>` : ''}</g>`;
  }).join('');
  const b = Math.max(300, x + 6);
  return `<svg class="lb-balk" viewBox="0 0 ${b} 104" role="img" aria-label="${noten.length} noten"><path class="lb-lijn" d="${reeks(5, i => `M6 ${32 + i * 10} H${b - 6} `)}"/>
    <path class="lb-sleutel" d="M12 32 V72"/><path class="lb-sleutel lb-sleutel--dun" d="M18 32 V72 M19 52 C24 52 26 48 27 45 C29 51 40 50 40 41 C40 32 28 30 26 36 M19 52 C24 52 26 56 27 59 C29 53 40 54 40 63 C40 72 28 74 26 68"/>
    <path class="lb-lijn lb-lijn--eind" d="M${b - 13} 32 V72 M${b - 7.5} 32 V72"/>${uit}${leeg ? `<text class="lb-leeg" x="${b / 2 + 16}" y="57" text-anchor="middle">${leeg}</text>` : ''}</svg>`;
}
