// ════════════════════════════════════════════════════════════════════════════
//  DE ZEGELCIRKEL — een magische cirkel die uit de spreuk zelf volgt
// ════════════════════════════════════════════════════════════════════════════
// Niet elke spreuk heeft een plaat. Dan stond er een leeg vlak met een icoon;
// nu tekent het boek een cirkel die nergens anders op lijkt en toch iets zegt:
//
//   de rand       — de naam van de spreuk, rondom geschreven
//   de figuur     — de school: vlammen, een schild, een maalstroom, een oog, een
//                   bloem, een schijnbeeld, doorns of een tandrad
//   de punten     — level + 3: een cantrip heeft er drie, Wish telt er twaalf
//   de penningen  — de componenten V, S en M, en alleen die de spreuk vraagt
//   de losse ring — draait bij Concentration
//   de stippen    — een Ritual
//
// Wat er dan nog te kiezen valt (hoe ver de cirkel gedraaid ligt, welke ster van
// zeven punten, wat er langs de rand loopt) komt uit het id van de spreuk en niet uit `Math.random()`: jouw
// Fireball ziet er morgen hetzelfde uit, en die van je medespeler ook.

/** Een getallenreeks die bij deze tekst hoort: dezelfde tekst geeft dezelfde reeks. */
export function reeks(tekst) {
  let h = 2166136261;
  for (const c of String(tekst || '')) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = (h + 0x6D2B79F5) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
}

const _r = (x) => Math.round(x * 100) / 100;
const _punt = (r, graden) => { const a = (graden - 90) * Math.PI / 180; return [_r(r * Math.cos(a)), _r(r * Math.sin(a))]; };
const _esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Welke van V, S en M staan er in? Een tekst ("V, S, M (…)") of een lijst. */
export function componenten(c) {
  const kop = (Array.isArray(c) ? c.join(',') : String(c || '')).replace(/\(.*$/s, '');
  return ['V', 'S', 'M'].filter(x => new RegExp(`\\b${x}\\b`).test(kop));
}

/**
 * De lijnen van een ster met `n` punten waarbij je er telkens `stap` verder
 * springt. Delen die twee een factor, dan kom je te vroeg terug bij het begin en
 * is het geen ster maar een paar vormen over elkaar (zes punten, stap twee: de
 * twee driehoeken van een hexagram). Elke lus is er dan een.
 */
export function ster(n, stap, r, draai = 0) {
  const gehad = new Set(), uit = [];
  for (let s = 0; s < n; s++) {
    if (gehad.has(s)) continue;
    const lus = [];
    for (let i = s; !gehad.has(i); i = (i + stap) % n) { gehad.add(i); lus.push(_punt(r, draai + i * 360 / n)); }
    uit.push(lus);
  }
  return uit;
}

const _p = (r, g) => _punt(r, g).join(' ');
const _lijn = (d, k = '') => `<path d="${d}" class="sg-lijn ${k}" pathLength="1"/>`;
const _ring = (r, k = '', x = 0, y = 0) => `<circle${x || y ? ` cx="${x}" cy="${y}"` : ''} r="${r}" class="sg-lijn ${k}" pathLength="1"/>`;
const _vorm = (p, k = '') => `<polygon points="${p.map(x => x.join(',')).join(' ')}" class="sg-lijn ${k}" pathLength="1"/>`;
const _rond = (n, f, van = 0) => Array.from({ length: n }, (_, i) => f(van + i * 360 / n, i)).join('');

/**
 * De figuur in de cirkel, per school. Allemaal tussen straal 30 (het hart met het
 * schoolteken) en 72 (de punten), en allemaal met `n` als maat: wie de punten
 * telt kent het level, welke school het ook is. Wat in `sg-rond` of `sg-tegen`
 * staat blijft langzaam draaien, de ene kant op of de andere.
 */
const FIGUUR = {
  // Een ster met vlammen die uit het hart slaan.
  evocation: ({ n, stap, draai }) => ster(n, stap, 72, draai).map(p => _vorm(p, stap > 1 ? '' : 'sg-dun')).join('')
    + `<g class="sg-puls">${_rond(n, g => _lijn(`M${_p(31, g - 9)}Q${_p(50, g - 15)} ${_p(66, g)}Q${_p(52, g + 2)} ${_p(47, g + 9)}Q${_p(40, g + 13)} ${_p(31, g + 9)}`), draai)}</g>`,
  // Schild in schild: elke laag de andere kant op.
  abjuration: ({ n, draai }) => {
    const k = Math.cos(Math.PI / n), laag = (i) => _vorm(ster(n, 1, Math.max(34, 72 * k ** (i * (n > 6 ? 3 : 1)) - (n > 6 ? i * 5 : 0)), draai + i * 180 / n)[0], i % 2 ? 'sg-dun' : '');
    return laag(0) + `<g class="sg-tegen">${laag(1)}</g><g class="sg-rond">${laag(2)}</g>` + _ring(34 + 38 * .5, 'sg-streep');
  },
  // Een maalstroom: armen die naar het hart toe draaien, met drie manen eromheen.
  conjuration: ({ n, draai, kant }) => _rond(n, g => _lijn(`M${_p(72, g)}C${_p(66, g + kant * 34)} ${_p(50, g + kant * 62)} ${_p(31, g + kant * 74)}`) + _lijn(`M${_p(72, g)}C${_p(60, g + kant * 20)} ${_p(44, g + kant * 40)} ${_p(31, g + kant * 44)}`, 'sg-dun'), draai)
    + `<g class="sg-${kant > 0 ? 'rond' : 'tegen'}">${_rond(3, g => { const [x, y] = _punt(56, g); return _ring(8, 'sg-vol', x, y) + _ring(4, 'sg-dun', x, y); }, draai + 40)}</g>`,
  // Een oog dat opengaat, met een straal voor elke punt.
  divination: ({ n, draai }) => _rond(n, g => _lijn(`M${_p(72, g)}L${_p(49, g)}`, 'sg-dun'), draai)
    + `<g class="sg-oog">${_lijn('M-71 0Q0 -66 71 0Q0 66 -71 0Z', 'sg-vol')}${_lijn('M-62 0Q0 -54 62 0Q0 54 -62 0Z', 'sg-dun')}</g>`
    + `<g class="sg-rond">${_ring(36, 'sg-streep')}</g>`,
  // Een bloem: brede bladen met smalle ertussen.
  enchantment: ({ n, draai }) => {
    const blad = (g, r, w, k) => _lijn(`M${_p(30, g)}C${_p(r * .62, g - w)} ${_p(r * .95, g - w * .7)} ${_p(r, g)}C${_p(r * .95, g + w * .7)} ${_p(r * .62, g + w)} ${_p(30, g)}`, k);
    const w = Math.min(46, 200 / n);
    return `<g class="sg-adem">${_rond(n, g => blad(g, 72, w), draai)}${_rond(n, g => blad(g, 58, w * .5, 'sg-dun'), draai)}</g>${_rond(n, g => blad(g, 62, w * .55, 'sg-dun'), draai + 180 / n)}`;
  },
  // Schijnbeelden: evenveel ringen over elkaar, en alles nog eens ernaast.
  illusion: ({ n, draai }) => {
    const krans = (van, k) => _rond(n, g => { const [x, y] = _punt(36, g); return _ring(36, k, x, y); }, van);
    return `<g class="sg-rond">${krans(draai, n > 7 ? 'sg-dun' : '')}</g><g class="sg-tegen">${krans(draai + 90 / n, 'sg-dun sg-waas')}</g>`;
  },
  // Doorns die naar binnen steken en een ring die gebroken is.
  necromancy: ({ n, draai }) => { const w = Math.min(15, 62 / n);
    return _rond(n, g => _lijn(`M${_p(72, g - w)}Q${_p(52, g - w * .3)} ${_p(33, g)}Q${_p(52, g + w * .3)} ${_p(72, g + w)}`), draai)
      + _rond(n, g => _lijn(`M${_p(72, g - w * .6)}Q${_p(60, g)} ${_p(50, g)}Q${_p(60, g)} ${_p(72, g + w * .6)}`, 'sg-dun'), draai + 180 / n)
      + `<g class="sg-tegen">${_rond(3, g => _lijn(`M${_p(58, g + 14)}A58 58 0 0 1 ${_p(58, g + 106)}`))}</g>`; },
  // Een tandrad, met de tekens van de alchemist erin.
  transmutation: ({ n, draai }) => { const t = n * 2, b = 360 / t;
    return `<g class="sg-rond">${_lijn(`M${Array.from({ length: t }, (_, i) => { const g = i * b; return `${_p(61, g - b * .32)}L${_p(68, g - b * .2)}L${_p(68, g + b * .2)}L${_p(61, g + b * .32)}`; }).join('L')}Z`)}</g>`
      + `<g class="sg-tegen">${_ring(56, 'sg-dun')}${_vorm(ster(4, 1, 56, draai)[0])}${_vorm(ster(3, 1, 56, draai)[0], 'sg-dun')}${_vorm(ster(3, 1, 56, draai + 180)[0], 'sg-dun')}</g>`; },
  // Een school die wij niet kennen: gewoon de ster.
  ster: ({ n, stap, draai }) => ster(n, stap, 72, draai).map(p => _vorm(p)).join('')
    + (stap === 1 ? _vorm(ster(n, 1, 72 * Math.cos(Math.PI / n), draai + 180 / n)[0], 'sg-dun') : ''),
};
export const VORMEN = Object.keys(FIGUUR);

// ── De getekende figuren ────────────────────────────────────────────────────
// Naast de figuren van passer en liniaal is er per school een tweede, getekend
// zoals een alchemist hem in zijn notitieboek zet: een salamander, een slang die
// in haar staart bijt, wortels, een nachtvlinder. Alles bestaat uit één soort
// streek: een kromme die dik en dun wordt, zoals inkt uit een penseel.

/** Een vloeiende kromme door deze punten, in `fijn` stapjes per stuk (Catmull-Rom). */
export function kromme(p, fijn = 8) {
  const uit = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    for (let k = 0; k < fijn; k++) {
      const t = k / fijn, q = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      uit.push([q(0), q(1)]);
    }
  }
  return [...uit, p.at(-1)];
}
/** Eén penseelstreek: `dik(t)` is de halve dikte onderweg, van begin (0) tot eind (1). */
function streek(p, dik, k = '', fijn = 8) {
  const l = kromme(p, fijn), links = [], rechts = [];
  l.forEach(([x, y], i) => {
    const [ax, ay] = l[Math.max(0, i - 1)], [bx, by] = l[Math.min(l.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1, w = Math.max(.12, dik(i / (l.length - 1)));
    const nx = -(by - ay) / len * w, ny = (bx - ax) / len * w;
    links.push(`${_r(x + nx)} ${_r(y + ny)}`); rechts.unshift(`${_r(x - nx)} ${_r(y - ny)}`);
  });
  return `<path class="sg-inkt ${k}" d="M${[...links, ...rechts].join('L')}Z" pathLength="1"/>`;
}
const _punten = (...rg) => rg.map(([r, g]) => _punt(r, g));
const _spits = (b) => (t) => b * (1 - t) ** .8;                       // dik begin, dun eind
const _buik = (b) => (t) => b * Math.sin(Math.PI * t) ** .75;         // dun, dik, dun
const _blad = (r0, r1, g, b, bocht = 0, k = '') => streek(_punten([r0, g], [(r0 + r1) / 2, g + bocht], [r1, g + bocht * .4]), _buik(b), k);
const _stip = (x, y, r) => `<circle class="sg-inkt" cx="${_r(x)}" cy="${_r(y)}" r="${r}"/>`;
/** Een tak die zich `diep` keer splitst; met `blad` eindigt hij in een blad, anders in een punt. */
const _tak = (los, x, y, a, len, b, diep, blad) => { const k = (los() - .5) * .5, ex = x + Math.sin(a) * len, ey = y - Math.cos(a) * len, mx = x + Math.sin(a + k) * len * .5, my = y - Math.cos(a + k) * len * .5;
  let uit = streek([[x, y], [mx, my], [ex, ey]], (t) => b * (1 - t * .5));
  if (!diep) return uit + (blad ? streek([[ex, ey], [ex + Math.sin(a + .5) * 4, ey - Math.cos(a + .5) * 4], [ex + Math.sin(a) * 8, ey - Math.cos(a) * 8]], _buik(1.9)) : streek([[ex, ey], [ex + Math.sin(a - .4) * 6, ey - Math.cos(a - .4) * 6]], _spits(b * .5)));
  for (const z of [-1, 1]) uit += _tak(los, ex, ey, a + z * (.42 + los() * .2), len * .8, b * .6, diep - 1, blad);
  return uit; };

const GETEKEND = {
  // Een salamander om het hart, in een krans van vlammen.
  evocation: ({ n, draai, kant, los }) => {
    const h = (g) => kant * g + draai, lijf = [];
    for (let g = 6; g <= 250; g += 12) lijf.push(_punt(44.5 + .9 * Math.sin(g / 15), h(g)));
    // De staart krult naar buiten om.
    for (const [r, g] of [[47, 264], [53, 280], [59, 292], [62, 304], [59, 314], [55, 309], [55, 301]]) lijf.push(_punt(r, h(g)));
    const poot = (g, uit) => { const e = uit ? 57 : 34.5, k = _punt(e, h(g - (uit ? 6 : 9)));
      return streek([_punt(44.5, h(g)), _punt((44.5 + e) / 2 + (uit ? 1 : 0), h(g + 5)), k], (t) => 1.7 - t * .9)
        + [-13, -4, 5].map(v => streek([k, _punt(e + (uit ? 4 : -3.5) - Math.abs(v + 4) * .12, h(g - (uit ? 6 : 9) + v * .8))], (t) => .75 - t * .2)).join(''); };
    const oog = [_punt(46.6, h(-3)), _punt(42, h(-3))];
    return `<g class="sg-kronkel">${streek(lijf, (t) => t < .5 ? 1.9 + 2.2 * Math.sin(Math.PI * t) : 4.1 * (1 - (t - .5) * 2) ** .8 + .25)}
      ${streek(_punten([44.8, h(9)], [44.6, h(-1)], [44.4, h(-9)], [44.2, h(-15)]), (t) => t < .4 ? 1.8 + t * 6 : 4.2 * (1 - (t - .4) / .6) ** .55 + .4)}
      ${streek(_punten([44.2, h(-14)], [45.5, h(-19)], [44, h(-23)]), _spits(.6))}${poot(28, true)}${poot(24, false)}${poot(112, true)}${poot(108, false)}
      ${oog.map(([x, y]) => `<circle class="sg-oogje" cx="${x}" cy="${y}" r=".9"/>`).join('')}</g>`
      + _rond(n, g => { const b = Math.min(4.6, 14 / n + 1.6), z = los() < .5 ? 1 : -1, tong = (r1, g0, d) => streek(_punten([57, g0], [57 + (r1 - 57) * .45, g0 - z * 1.5], [57 + (r1 - 57) * .75, g0 + z * .5], [r1, g0 + z * 4]), (t) => d * Math.sin(Math.PI * Math.min(1, t + .03) ** .6));
        return `<g class="sg-puls">${tong(80, g, b)}${tong(69, g + z * b * 2.1, b * .55)}${tong(67, g - z * b * 1.9, b * .45)}</g>`; }, draai);
  },
  // De ouroboros: het slot dat zichzelf sluit, met een doorn voor elke punt.
  abjuration: ({ n, draai, kant }) => {
    const h = (g) => kant * g + draai, lijf = [];
    for (let g = 0; g <= 338; g += 13) lijf.push(_punt(51 + 1.8 * Math.sin(g / 14), h(g)));
    const schub = Array.from({ length: 30 }, (_, i) => { const g = 14 + i * 9.6, w = 4.6 - i * .11; return `M${_p(51 + w, h(g))}Q${_p(51, h(g + 7))} ${_p(51 - w, h(g))}`; }).join('');
    const [ox, oy] = _punt(54, h(-1));
    return `<g class="sg-rond">${streek(lijf, (t) => 5.4 * (1 - t) ** .5 + .3, 'sg-hol')}<path class="sg-schub" d="${schub}"/>
      ${streek(_punten([51, h(7)], [52.5, h(-4)], [51.5, h(-15)]), (t) => 5.4 + 2.4 * Math.sin(Math.PI * Math.min(1, t * 1.5)) - 4.6 * t)}
      ${streek(_punten([49, h(-13)], [46, h(-19)], [47.5, h(-23)]), _spits(.7))}${streek(_punten([49, h(-13)], [43.5, h(-18)], [42.5, h(-22)]), _spits(.7))}<circle class="sg-oogje" cx="${ox}" cy="${oy}" r="1.1"/></g>`
      + _rond(n, g => streek(_punten([62, g - 9], [64, g - 2], [76, g]), _spits(1.6)) + streek(_punten([62, g + 9], [64, g + 2], [76, g]), _spits(1.6)), draai)
      + _rond(n, g => streek(Array.from({ length: 5 }, (_, i) => _punt(63 - Math.abs(i - 2) * .5, g + 9 + i * (360 / n - 18) / 4)), _buik(1)), draai);
  },
  // Ranken die zich uit de rand losmaken en omkrullen.
  conjuration: ({ n, draai, kant, los }) => _rond(n, g => {
    const h = (x) => g + kant * x, ver = Math.min(70, 40 + 150 / n), s = Math.min(8.5, 40 / n + 3), diep = 43 + los() * 3;
    // De krul: een spiraal die aansluit op de richting waarin de rank aankomt.
    const [mx, my] = _punt(diep + s, h(ver)), krul = Array.from({ length: 13 }, (_, i) => { const a = (h(ver) + 180 + kant * i * -38) * Math.PI / 180, q = s * (1 - i / 14); return [mx + q * Math.sin(a), my - q * Math.cos(a)]; });
    return streek([_punt(76, g), _punt(72, h(ver * .22)), _punt(62, h(ver * .5)), _punt(diep + 5, h(ver * .76)), ...krul], (t) => .5 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** .8, '', 5)
      + _blad(66, 55, h(ver * .4), 1.7, -kant * 7) + _blad(69, 76, h(ver * .34), 1.4, kant * 9) + _stip(..._punt(diep + s, h(ver)), 1.1);
  }, draai),
  // De zon met een oog erin; elke straal is er een, om en om recht en golvend.
  divination: ({ n, draai }) => `<g class="sg-oog">${streek([[-47, 2], [-30, -21], [0, -33], [30, -21], [47, 2]], (t) => .5 + 2.6 * Math.sin(Math.PI * t))}${streek([[-47, 2], [-28, 20], [0, 31], [28, 20], [47, 2]], (t) => .4 + 1.3 * Math.sin(Math.PI * t))}
      ${[-34, -18, 0, 18, 34].map(x => streek([[x, -31 + Math.abs(x) * .34], [x * 1.1, -36 + Math.abs(x) * .3], [x * 1.28, -41 + Math.abs(x) * .32]], _spits(1.1))).join('')}
      ${streek([[47, 2], [54, 5], [57, 1]], _spits(1.2))}${streek([[-20, 33], [-24, 42], [-17, 48], [-12, 43]], _spits(1.4))}</g>`
    + _rond(n, (g, i) => i % 2 ? streek(_punten([53, g], [59, g + 5], [66, g - 4], [74, g]), _spits(2.2)) : streek(_punten([53, g], [74, g]), _spits(3)), draai)
    + _rond(n, g => streek(_punten([55, g], [62, g]), _spits(1)), draai + 180 / n),
  // Een rozenkrans: een stengel die slingert, met een bloem voor elke punt.
  enchantment: ({ n, draai, kant }) => {
    const stengel = Array.from({ length: n * 6 + 1 }, (_, i) => _punt(52 + 6 * Math.sin(i * Math.PI / 3), draai + i * 60 / n));
    const roos = (g) => { const [x, y] = _punt(64, g), s = Math.min(8, 30 / Math.sqrt(n) - 1), pt = (r, a) => { const [dx, dy] = _punt(r, a); return [x + dx, y + dy]; };
      return [0, 72, 144, 216, 288].map(a => streek([pt(s * .35, g + a - 30), pt(s, g + a - 24), pt(s * 1.05, g + a + 22), pt(s * .4, g + a + 40)], _buik(s * .17))).join('')
        + streek([pt(s * .5, g), pt(s * .45, g + 120), pt(s * .3, g + 230), pt(.4, g)], (t) => .8 - t * .5); };
    return streek(stengel, () => .85, '', 3) + `<g class="sg-adem">${_rond(n, roos, draai)}</g>`
      + _rond(n, g => _blad(50, 39, g, 2.6, kant * 9) + _blad(50, 36, g + 120 / n, 2.2, -kant * 9) + streek(_punten([54, g + 60 / n], [59, g + 75 / n]), _spits(1)), draai + 180 / n);
  },
  // Een nachtvlinder om het hart, en de maan in evenveel gestalten.
  illusion: ({ n, draai }) => {
    const vleugel = (z) => { const q = (...p) => p.map(([x, y]) => [x * z, y]);
      return streek(q([8, -20], [22, -46], [46, -52], [57, -38], [47, -14], [26, -3]), _buik(1.5)) + streek(q([26, -3], [44, 6], [46, 26], [32, 43], [17, 36], [9, 22]), _buik(1.4))
        + streek(q([27, 41], [33, 50], [28, 58]), _spits(1.6))
        + [[[22, -20], [36, -36], [50, -42]], [[26, -14], [40, -24], [54, -30]], [[27, 4], [35, 16], [40, 28]], [[23, 12], [27, 26], [28, 38]]].map(l => streek(q(...l), _spits(.7))).join('')
        + `<circle class="sg-lijn" cx="${41 * z}" cy="-31" r="5" pathLength="1"/>${_stip(41 * z, -31, 2.2)}${_stip(34 * z, 20, 2)}`
        + streek(q([4, -29], [9, -44], [20, -57]), _spits(.9)) + [0, 1, 2, 3].map(i => streek(q([7 + i * 3.4, -39 - i * 4.6], [2 + i * 3.6, -43 - i * 4.8]), _spits(.5))).join(''); };
    return `<g class="sg-fladder">${vleugel(1)}${vleugel(-1)}</g>` + _rond(n, (g, i) => { const [x, y] = _punt(72, g), f = Math.abs(((i / n) * 2 + 1) % 2 - 1) * 2 - 1, z = i < n / 2 ? 1 : 0;
      return `<path class="sg-inkt" d="M${x} ${_r(y - 5)}A5 5 0 0 ${z} ${x} ${_r(y + 5)}A${_r(Math.max(.2, Math.abs(f) * 5))} 5 0 0 ${(f > 0) === !z ? 1 : 0} ${x} ${_r(y - 5)}Z"/>`; }, draai);
  },
  // Wortels die uit het hart groeien en zich splitsen.
  necromancy: ({ n, draai, los }) => _rond(n, g => { const a = g * Math.PI / 180, diep = n > 8 ? 1 : 2;
    return _tak(los, Math.sin(a) * 27, -Math.cos(a) * 27, a, diep === 1 ? 23 : 18, Math.min(3.2, 12 / n + 1.2), diep, false); }, draai)
    // Botten ertussen, zolang er plek is.
    + (n > 7 ? _rond(n, g => _stip(..._punt(58, g), 1), draai + 180 / n) : _rond(n, g => { const [x, y] = _punt(56, g), a = (g + 50) * Math.PI / 180, c = Math.cos(a), t = Math.sin(a);
      return streek([[x - 6 * c, y - 6 * t], [x, y], [x + 6 * c, y + 6 * t]], (q) => .75 + Math.abs(q - .5)) + [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => _stip(x + i * 6.8 * c - j * 1.3 * t, y + i * 6.8 * t + j * 1.3 * c, 1.7)).join(''); }, draai + 180 / n)),
  // Een boom die boven en onder groeit: wat erin gaat komt er als iets anders uit.
  transmutation: ({ n, draai, los }) => {
    const kant = (o, blad) => [-1.05, -.36, .36, 1.05].map(a => _tak(los, Math.sin(o + a) * 28, -Math.cos(o + a) * 28, o + a * .92, 13, 2.2, 2, blad)).join('');
    const teken = (i, x, y) => `<g transform="translate(${x} ${y})">${_ring(8.5, 'sg-vol')}<path class="sg-lijn" pathLength="1" d="${['M0 -5L4.6 3H-4.600Z', 'M0 5L4.6 -3H-4.600Z', 'M0 -5L4.6 3H-4.600ZM-4.6 -.8H4.6', 'M0 5L4.6 -3H-4.600ZM-4.6 .8H4.6'][i]}"/></g>`;
    return kant(0, true) + kant(Math.PI, false) + [[0, 90], [1, 270]].map(([i, g]) => teken(i + (n % 2) * 2, ..._punt(56, g))).join('') + _rond(n, g => streek(_punten([68, g - 5], [71, g], [68, g + 5]), _buik(1)), draai);
  },
};

/** Het embleem in het hart: het teken van de school, met hetzelfde penseel getekend. */
const _rondje = (x, y, rx, ry, dik, van = 0, tot = 360) => streek(Array.from({ length: 13 }, (_, i) => { const a = (van + (tot - van) * i / 12) * Math.PI / 180; return [x + rx * Math.sin(a), y - ry * Math.cos(a)]; }), dik, '', 4);
const _zwel = (a, b) => (t) => a + b * Math.sin(Math.PI * t);
const HART = {
  // Een vlam om een vlam.
  evocation: () => streek([[1, 18], [-10, 14], [-12, 4], [-5, -5], [-3, -12], [1, -21]], _zwel(.4, 2.3)) + streek([[1, 18], [11, 13], [12, 3], [7, -4], [8, -11]], _zwel(.4, 2.1))
    + streek([[8, -4], [3, -7], [1, -21]], _spits(1.2)) + streek([[0, 14], [-5, 9], [-1, 2], [1, -5]], (t) => 3.1 * Math.sin(Math.PI * Math.min(1, t + .05)) ** .7) + streek([[3, 13], [6, 8], [4, 3]], _buik(1.3)),
  // Een schild met een slot erin.
  abjuration: () => streek([[0, -18], [-8, -14], [-15, -14], [-14, 2], [-8, 12], [0, 20]], _zwel(.8, 1.3)) + streek([[0, -18], [8, -14], [15, -14], [14, 2], [8, 12], [0, 20]], _zwel(.8, 1.3))
    + _stip(0, -3, 3.8) + streek([[0, -2], [0, 4], [0, 10]], (t) => 1.2 + t * 2.2) + [[-9, -9], [9, -9], [-8, 3], [8, 3]].map(([x, y]) => _stip(x, y, .9)).join(''),
  // Een kolk met vonken eromheen.
  conjuration: () => streek(Array.from({ length: 26 }, (_, i) => { const a = i * .5, q = 1 + i * .58; return [q * Math.cos(a), q * Math.sin(a)]; }), (t) => .5 + 2 * Math.sin(Math.PI * t ** 1.3), '', 4)
    + [[-15, -13, 5], [15, -15, 3.6], [-10, 18, 3.4]].map(([x, y, q]) => streek([[x, y - q], [x, y], [x, y + q]], _buik(q * .28)) + streek([[x - q * .8, y], [x, y], [x + q * .8, y]], _buik(q * .28))).join(''),
  // De iris van het oog eromheen, met een kattenpupil.
  divination: () => _rondje(0, 0, 18, 18, _zwel(.7, .9)) + _rond(22, (g, i) => streek(_punten([17, g], [i % 2 ? 11 : 8, g + 3]), _spits(1.1))) + streek([[0, -13], [0, 0], [0, 13]], _buik(4.4)),
  // Een hart met een doorn erdoor.
  enchantment: () => streek([[0, -8], [-5, -16], [-14, -14], [-16, -4], [-9, 7], [1, 18]], _zwel(.6, 2)) + streek([[0, -8], [6, -15], [14, -12], [15, -3], [9, 7], [1, 18]], _zwel(.6, 1.5))
    + streek([[-19, 11], [-4, 2], [8, -6], [20, -17]], (t) => .5 + t * .7) + streek([[20, -17], [13, -16]], _spits(1.4)) + streek([[20, -17], [18, -10]], _spits(1.4)) + [[-13, 7], [-9, 5]].map(([x, y]) => streek([[x, y], [x - 5, y - 1]], _spits(.9)) + streek([[x, y], [x - 1, y + 5]], _spits(.9))).join(''),
  // De maan van opzij, met een half dichtgeknepen oog.
  illusion: () => streek([[7, -19], [-7, -15], [-14, -1], [-8, 14], [7, 19]], _zwel(.3, 1.6)) + streek([[7, -19], [1, -13], [0, -6], [5, -1], [1, 3], [3, 7], [1, 11], [7, 19]], _zwel(.4, .7), '', 6)
    + streek([[-7, -6], [-4, -4], [-1, -6]], _buik(1)) + streek([[-2, 6], [-5, 7], [-7, 5]], _spits(.8)) + streek([[14, -9], [14, -3], [14, 3]], _buik(1.3)) + streek([[9, -3], [14, -3], [19, -3]], _buik(1.3)),
  // Een schedel.
  necromancy: () => streek([[-7, 11], [-8, 7], [-14, 3], [-15, -7], [-8, -17], [2, -18.5], [12, -13], [15, -3], [12, 5], [8, 7], [7, 11]], _zwel(.7, 1.3)) + streek([[-7, 11], [-6, 16], [0, 18], [6, 16], [7, 11]], _zwel(.7, .5))
    + streek([[-10, -2], [-6, -4], [-3, -1]], (t) => 3.4 * Math.sin(Math.PI * t) ** .5) + streek([[3, -1], [7, -4], [10, -1]], (t) => 3.2 * Math.sin(Math.PI * t) ** .5) + streek([[0, 2], [-.6, 7]], (t) => .4 + t * 1.2)
    + [-3.6, 0, 3.6].map(x => streek([[x, 11], [x * 1.05, 16.5]], _buik(.6))).join('') + streek([[5, -17], [3, -13], [6, -10]], _spits(.6)),
  // Het teken van kwik, dat vloeibaar metaal is en dus van alles kan worden.
  transmutation: () => _rondje(0, -3, 8, 7.5, _zwel(.9, .9)) + streek([[-9, -19], [-7, -12], [0, -10], [7, -12], [9, -19]], (t) => .3 + 1.6 * Math.sin(Math.PI * t)) + streek([[0, 5], [.5, 12], [0, 20]], (t) => 1.5 - t * .8) + streek([[-7, 13], [0, 12], [7, 12.6]], _buik(1.5)),
  // Een vierpuntige ster.
  ster: () => [0, 90].map(g => streek(_punten([17, g], [0, 0], [17, g + 180]), _buik(3))).join('') + [45, 135].map(g => streek(_punten([9, g], [0, 0], [9, g + 180]), _buik(1.4))).join(''),
};

/** Wat er langs de binnenrand loopt: streepjes, driehoekjes, kralen, een touw of een onleesbaar handschrift. */
const RANDWERK = [
  (n) => _rond(n, (g) => `M${_p(82, g)}L${_p(Math.round(g) % 30 ? 79.5 : 77, g)}`),
  (n) => _rond(n / 2, (g) => `M${_p(82, g - 3)}L${_p(77, g)}L${_p(82, g + 3)}`),
  (n) => _rond(n / 2, (g) => { const [x, y] = _punt(79, g); return `M${x - 1} ${y}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0`; }),
  (n) => { const m = n / 2; return `M${_p(82, 0)}` + _rond(m, (g) => `Q${_p(76, g + 90 / m)} ${_p(79, g + 180 / m)}T${_p(82, g + 360 / m)}`); },
  (n, los) => _rond(n * 1.5, (g) => { const w = 90 / n, q = () => _p(77 + los() * 4.5, g + (los() - .5) * 2 * w); return `M${_p(77 + los() * 2, g - w)}Q${q()} ${q()}${los() < .6 ? `T${q()}` : ''}${los() < .35 ? `M${q()}L${q()}` : ''}`; }),
];

/**
 * Hoe de cirkel getekend wordt. `trek` is de beweging van de lijn (de keyframes in
 * de css), `lagen` hoeveel seconden rand, figuur en hart wachten, en `letter` wanneer
 * de letter op plek `t` (0 tot 1, met de klok mee vanaf het beginpunt) verschijnt.
 */
export const TEKENWIJZE = {
  rond:      { trek: 'sg-trek',         lagen: [0, .15, .3],  letter: (t) => t },
  tegen:     { trek: 'sg-trek-tegen',   lagen: [0, .15, .3],  letter: (t) => 1 - t },
  samen:     { trek: 'sg-trek-samen',   lagen: [0, .25, .5],  letter: (t) => 1 - Math.abs(2 * t - 1) },  // twee pennen die elkaar aan de overkant treffen
  stukken:   { trek: 'sg-trek-stukken', lagen: [0, .1, .3],   letter: (t) => t * 6 % 1 },                // zes pennen tegelijk
  binnenuit: { trek: 'sg-trek-samen',   lagen: [.75, .35, 0], letter: (t, q) => q },
  buitenin:  { trek: 'sg-trek-tegen',   lagen: [0, .5, 1],    letter: (t, q) => q },
};

/** De cirkel als svg-tekst. Elke lijn is `currentColor`; kleur en beweging staan in de css. */
export function sigil({ index, name, level = 0, components, concentration, ritual, vorm } = {}) {
  const toeval = reeks(index || name);
  const n = Math.max(0, Math.min(9, Number(level) || 0)) + 3;
  const stappen = n < 5 ? [1] : Array.from({ length: Math.floor((n - 1) / 2) - 1 }, (_, i) => i + 2);
  const stap = stappen[Math.floor(toeval() * stappen.length)];
  const draai = n === 3 ? 0 : Math.floor(toeval() * 4) * (90 / n);
  // De naam rondom. Letter voor letter gedraaid en niet met <textPath>: die
  // wijst naar een id, en een omslaand blad is een kopie zónder id's.
  const woord = `${String(name || '').toUpperCase()} · `;
  const letters = [...woord.repeat(Math.max(1, Math.round(50 / woord.length)))];
  const schuin = toeval() * 360;

  const strepen = [24, 36, 48, 60][Math.floor(toeval() * 4)];
  const maat = RANDWERK[Math.floor(toeval() * RANDWERK.length)](strepen, toeval);
  const punten = Array.from({ length: n }, (_, i) => _punt(72, draai + i * 360 / n));
  const hoek = toeval() * 120;
  const penning = componenten(components).map((c, i) => {
    const [x, y] = _punt(82, hoek + i * 120);
    return `<g class="sg-penning" transform="translate(${x} ${y})"><circle r="9"/><text y=".5">${c}</text></g>`;
  }).join('');

  const soort = FIGUUR[vorm] ? vorm : 'ster';
  // Twee op de drie spreuken zijn getekend, de rest is gemeten.
  const getekend = GETEKEND[soort] && toeval() < .67;
  const figuur = (getekend ? GETEKEND : FIGUUR)[soort]({ n, stap, draai, kant: toeval() < .5 ? 1 : -1, los: toeval });

  // Pas na de figuur gekozen: zo verandert een nieuwe tekenwijze niets aan de cirkel zelf.
  const wijzen = Object.keys(TEKENWIJZE), wijze = wijzen[Math.floor(toeval() * wijzen.length)], { trek, lagen, letter } = TEKENWIJZE[wijze];
  const wacht = (i) => `style="--wacht:${lagen[i]}s"`;
  const rand = letters.map((l, i) => l === ' ' ? '' :
    `<text style="--l:${_r(letter(i / letters.length, toeval()))}" transform="rotate(${_r(schuin + i * 360 / letters.length)}) translate(0 -88)">${_esc(l)}</text>`).join('');
  // Een svg-cirkel begint altijd rechts; de draai zet de pen op het begin van de naam.
  const pen = `transform="rotate(${_r(schuin - 90)})"`;

  return `<svg class="sigil sigil--${soort}${getekend ? ' sigil--inkt' : ''}" data-wijze="${wijze}" style="--trek:${trek}" viewBox="-108 -108 216 216" aria-hidden="true">
    <g ${wacht(0)}><g ${pen}>${_ring(104)}${_ring(100, 'sg-dun')}${_ring(82)}</g><g class="sg-rand">${rand}</g><path class="sg-maat" d="${maat}"/></g>
    <g ${wacht(1)}><g class="sg-figuur">${figuur}</g></g>
    ${concentration ? `<circle r="50" class="sg-draait" stroke-dasharray="38 7 4 7"/>` : ''}
    ${ritual ? `<g class="sg-stip">${Array.from({ length: 12 }, (_, i) => { const [x, y] = _punt(43, i * 30); return `<circle cx="${x}" cy="${y}" r="1.7"/>`; }).join('')}</g>` : ''}
    <g class="sg-knoop">${punten.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>
    <circle r="30" class="sg-hart"/><g ${wacht(2)}><g ${pen}>${_ring(30)}${_ring(26, 'sg-dun')}</g><g class="sg-embleem">${HART[soort]()}</g></g>${penning}
  </svg>`;
}
