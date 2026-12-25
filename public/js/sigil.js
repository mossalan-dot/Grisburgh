// ════════════════════════════════════════════════════════════════════════════
//  DE ZEGELCIRKEL — een magische cirkel die uit de spreuk zelf volgt
// ════════════════════════════════════════════════════════════════════════════
// Niet elke spreuk heeft een plaat. Dan stond er een leeg vlak met een icoon;
// nu tekent het boek een cirkel die nergens anders op lijkt en toch iets zegt:
//
//   de rand       — de naam van de spreuk, rondom geschreven
//   de ster       — level + 3 punten: een cantrip is een driehoek, Wish telt er 12
//   de penningen  — de componenten V, S en M, en alleen die de spreuk vraagt
//   de losse ring — draait bij Concentration
//   de stippen    — een Ritual
//
// Wat er dan nog te kiezen valt (hoe ver de cirkel gedraaid ligt, welke ster van
// zeven punten) komt uit het id van de spreuk en niet uit `Math.random()`: jouw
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

/** De cirkel als svg-tekst. Elke lijn is `currentColor`; kleur en beweging staan in de css. */
export function sigil({ index, name, level = 0, components, concentration, ritual } = {}) {
  const toeval = reeks(index || name);
  const n = Math.max(0, Math.min(9, Number(level) || 0)) + 3;
  const stappen = n < 5 ? [1] : Array.from({ length: Math.floor((n - 1) / 2) - 1 }, (_, i) => i + 2);
  const stap = stappen[Math.floor(toeval() * stappen.length)];
  const draai = n === 3 ? 0 : Math.floor(toeval() * 4) * (90 / n);
  const ring = (r, k = '') => `<circle r="${r}" class="sg-lijn ${k}" pathLength="1"/>`;
  const vorm = (p, k = '') => `<polygon points="${p.map(x => x.join(',')).join(' ')}" class="sg-lijn ${k}" pathLength="1"/>`;

  // De naam rondom. Letter voor letter gedraaid en niet met <textPath>: die
  // wijst naar een id, en een omslaand blad is een kopie zónder id's.
  const woord = `${String(name || '').toUpperCase()} · `;
  const letters = [...woord.repeat(Math.max(1, Math.round(50 / woord.length)))];
  const schuin = toeval() * 360;
  const rand = letters.map((l, i) => l === ' ' ? '' :
    `<text transform="rotate(${_r(schuin + i * 360 / letters.length)}) translate(0 -88)">${_esc(l)}</text>`).join('');

  const strepen = [24, 36, 48, 60][Math.floor(toeval() * 4)];
  const maat = Array.from({ length: strepen }, (_, i) => {
    const g = i * 360 / strepen, [a, b] = _punt(82, g), [c, d] = _punt(i % (strepen / 12) ? 79.5 : 77, g);
    return `M${a} ${b}L${c} ${d}`;
  }).join('');
  const punten = Array.from({ length: n }, (_, i) => _punt(72, draai + i * 360 / n));
  const hoek = toeval() * 120;
  const penning = componenten(components).map((c, i) => {
    const [x, y] = _punt(82, hoek + i * 120);
    return `<g class="sg-penning" transform="translate(${x} ${y})"><circle r="9"/><text y=".5">${c}</text></g>`;
  }).join('');

  return `<svg class="sigil" viewBox="-108 -108 216 216" aria-hidden="true">
    ${ring(104)}${ring(100, 'sg-dun')}<g class="sg-rand">${rand}</g>${ring(82)}<path class="sg-maat" d="${maat}"/>
    ${ster(n, stap, 72, draai).map(p => vorm(p)).join('')}
    ${stap === 1 ? vorm(ster(n, 1, 72 * Math.cos(Math.PI / n), draai + 180 / n)[0], 'sg-dun') : ''}
    ${concentration ? `<circle r="50" class="sg-draait" stroke-dasharray="38 7 4 7"/>` : ''}
    ${ritual ? `<g class="sg-stip">${Array.from({ length: 12 }, (_, i) => { const [x, y] = _punt(43, i * 30); return `<circle cx="${x}" cy="${y}" r="1.7"/>`; }).join('')}</g>` : ''}
    <g class="sg-knoop">${punten.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>
    <circle r="30" class="sg-hart"/>${ring(30)}${ring(26, 'sg-dun')}${penning}
  </svg>`;
}
