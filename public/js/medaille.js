// ════════════════════════════════════════════════════════════════════════════
//  DE MEDAILLE: elk wapen zijn eigen onderscheiding
// ════════════════════════════════════════════════════════════════════════════
// Een medaille zegt drie dingen. Het lint is de mastery: elke property heeft zijn
// eigen kleuren én zijn eigen streeppatroon, zodat je ze ook uit elkaar houdt als
// je kleuren slecht ziet. Het model is het wapen: hoe hij hangt (`HANG`), welke
// rand hij heeft (`VORM`) en wat eromheen zit (`TOOI`). Op de penning staat het
// wapen in reliëf, uit dezelfde tekening als op de werkbank: brons voor Simple,
// zilver voor Martial. Een nieuw model is een regel in `MODEL`.
import { blauwdrukSvg } from './blauwdruk.js?v=4';

const n = (x) => Math.round(x * 10) / 10;
// Lint: banen van links naar rechts als [kleur, breedte].
export const MASTERY = {
  Cleave: { lint: [['#8f1d1d', 3], ['#f0cf7c', 1], ['#8f1d1d', 3]], email: '#8f1d1d' },
  Graze:  { lint: [['#e9e4d2', 1], ['#4f5d3a', 1], ['#e9e4d2', 1], ['#4f5d3a', 1], ['#e9e4d2', 1]], email: '#4f5d3a' },
  Nick:   { lint: [['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1]], email: '#2a2620' },
  Push:   { lint: [['#1f4f8b', 2], ['#f4f1e6', 3], ['#1f4f8b', 2]], email: '#1f4f8b' },
  Sap:    { lint: [['#54307a', 5], ['#d9c5ee', 1], ['#54307a', 1]], email: '#54307a' },
  Slow:   { lint: [['#14625f', 1], ['#a8dcd2', 3], ['#14625f', 1]], email: '#14625f' },
  Topple: { lint: [['#c2611b', 3], ['#3d2412', 3]], email: '#8a4210' },
  Vex:    { lint: [['#2d6b34', 2], ['#c9302c', 1], ['#f4f1e6', 1], ['#c9302c', 1], ['#2d6b34', 2]], email: '#2d6b34' },
};
const ORDE = { lint: [['#7a1620', 2], ['#e0ae3c', 1], ['#7a1620', 2]], email: '#7a1620' };

// ── De rand van de penning ───────────────────────────────────────────────────
const pool = (r, g) => { const h = g * Math.PI / 180; return `${n(r * Math.cos(h))} ${n(r * Math.sin(h))}`; };
const punten = (aantal, buiten, binnen, draai = -90) => `M${Array.from({ length: aantal * 2 }, (_, i) => pool(i % 2 ? binnen : buiten, draai + i * 180 / aantal)).join('L')}Z`;
const lobben = (aantal, r, uit, draai = -90) => `M${pool(r, draai - 180 / aantal)}${Array.from({ length: aantal }, (_, i) => `Q${pool(uit, draai + i * 360 / aantal)} ${pool(r, draai + (i + .5) * 360 / aantal)}`).join('')}Z`;
const armen = (f) => `M${[0, 90, 180, 270].map(g => f.map(([r, h]) => pool(r, g + h - 90)).join('L')).join('L')}Z`;
export const VORM = {
  rond: ['M0 -33A33 33 0 1 1 -.1 -33Z', 24.5], ovaal: ['M0 -39A29 39 0 1 1 -.1 -39Z', 22], acht: [punten(4, 35, 35, -112.5), 24.5], zes: [punten(3, 38, 38), 24.5], ruit: ['M0 -42Q9 -9 38 0Q9 9 0 42Q-9 9 -38 0Q-9 -9 0 -42Z', 20], zon: [punten(16, 37, 30), 24.5],
  ster5: [punten(5, 42, 25), 21], ster6: [punten(6, 40, 26), 21.5], ster7: [punten(7, 40, 28), 23], ster8: [punten(8, 40, 28), 23.5], bloem: [lobben(8, 29, 43), 24], roos: [lobben(5, 26, 52), 22], tandwiel: [punten(12, 36, 31, -97), 24.5],
  schild: ['M0 -35Q16 -29 31 -30Q35 8 0 38Q-35 8 -31 -30Q-16 -29 0 -35Z', 22], spits: ['M-30 -33H30V2Q28 24 0 40Q-28 24 -30 2Z', 23], druppel: ['M0 -42Q9 -26 24 -16A30 30 0 1 1 -24 -16Q-9 -26 0 -42Z', 23],
  kruis: ['M-9 -18Q-13 -30 -18 -38Q0 -33 18 -38Q13 -30 9 -18L18 -9Q30 -13 38 -18Q33 0 38 18Q30 13 18 9L9 18Q13 30 18 38Q0 33 -18 38Q-13 30 -9 18L-18 9Q-30 13 -38 18Q-33 0 -38 -18Q-30 -13 -18 -9Z', 19], malta: [armen([[14, -45], [42, -24], [33, 0], [42, 24]]), 17.5], plus: [armen([[17, -45], [38, -17], [40, 0], [38, 17]]), 18.5], klaver: [armen([[13, -45], [30, -27], [40, -15], [42, 0], [40, 15], [30, 27]]), 18.5],
};
// ── Wat er omheen zit ────────────────────────────────────────────────────────
const blad = (r, g, d) => `<path d="M0 0Q5 -5 11 0Q5 5 0 0Z" transform="rotate(${n(g)}) translate(${r} 0) rotate(${d})"/>`;
const vlerk = [0, 1, 2, 3].map(i => `<path d="M20 ${-8 + i * 7}Q${46 - i * 4} ${-27 + i * 8} ${47 - i * 5} ${-15 + i * 9}Q${38 - i * 4} ${-6 + i * 8} 20 ${i * 6}Z"/>`).join('');
const TOOI = {
  '': () => '',
  krans: () => `<g class="mk-groen">${Array.from({ length: 11 }, (_, i) => [1, -1].map(s => blad(33, 90 - s * (12 + i * 13.5), s * -118) + blad(37, 90 - s * (16 + i * 13.5), s * -70)).join('')).join('')}</g>`,
  stralen: () => `<path d="${punten(24, 45, 30)}"/>`,
  kling: () => [45, -45].map(g => `<g transform="rotate(${g})"><path d="M-2.4 -46L0 -51L2.4 -46V34H-2.4Z"/><path d="M-9 32H9V36H-9ZM-2.4 36H2.4V46H-2.4Z"/></g>`).join(''),
  vlerken: () => `${vlerk}<g transform="scale(-1 1)">${vlerk}</g>`,
  kroon: () => '<path d="M-14 -33L-18 -50L-9 -43L0 -54L9 -43L18 -50L14 -33Z"/>',
  parels: () => Array.from({ length: 20 }, (_, i) => { const [x, y] = pool(39, i * 18).split(' '); return `<circle cx="${x}" cy="${y}" r="2.9"/>`; }).join(''),
};
// ── Hoe hij hangt ────────────────────────────────────────────────────────────
// Elke baan wordt een strook over de breedte `b`; `vlak` zegt hoe hoog die op plek x begint en eindigt.
const stroken = (banen, b, van, tot) => { const som = banen.reduce((s, [, x]) => s + x, 0); let x = -b; return banen.map(([k, w]) => { const a = x, z = x + w * 2 * b / som, mid = a < 0 && z > 0; x = z; return `<path d="M${n(a)} ${n(van(a))}${mid ? `L0 ${n(van(0))}` : ''}L${n(z)} ${n(van(z))}L${n(z)} ${n(tot(z))}${mid ? `L0 ${n(tot(0))}` : ''}L${n(a)} ${n(tot(a))}Z" fill="${k}"/>`; }).join(''); };
const speld = (b, y = 5) => `<path class="mk-speld" d="M${-b} ${y}H${b}Q${b + 3} ${y + 4} ${b} ${y + 9}H${-b}Q${-b - 3} ${y + 4} ${-b} ${y}Z" fill="url(#bd-goud)"/>`;
const oog = (y = 80) => `<circle class="mk-oog" cy="${y}" r="5"/>`, plooi = (b) => `<path class="mk-lint-plooi" d="M${-b} 12H${b}V18H${-b}Z"/>`;
const HANG = {
  // Het gewone lint, met een punt onderaan.
  punt: (l) => `<g class="mk-lint">${stroken(l, 22, () => 12, x => 62 + 18 * (1 - Math.abs(x) / 22))}${plooi(22)}</g>${speld(27)}${oog()}`,
  // Recht en breed, met een stang eronder.
  stang: (l) => `<g class="mk-lint">${stroken(l, 25, () => 12, () => 64)}${plooi(25)}</g>${speld(30)}<path class="mk-speld" d="M-30 62H30V69H-30ZM-5 69H5L3 78H-3Z" fill="url(#bd-goud)"/>`,
  // Gevouwen tot een driehoek: van een punt boven naar breed onder.
  wig: (l) => `<g class="mk-lint">${stroken(l, 29, x => 8 + Math.abs(x) * 1.45, x => 78 - Math.abs(x) * .86)}</g><circle class="mk-speld" cy="10" r="5.5" fill="url(#bd-goud)"/>${oog(79)}`,
  // Om de hals: twee banden die onderaan samenkomen.
  hals: (l) => `<g class="mk-lint">${[-1, 1].map(s => `<g transform="translate(${s * 21} 38) rotate(${s * 28}) scale(${s} 1)">${stroken(l, 11, () => -36, () => 40)}</g>`).join('')}</g><path class="mk-speld" d="M-9 64H9L6 77H-6Z" fill="url(#bd-goud)"/>${oog(80)}`,
  // Een strik met twee slippen.
  strik: (l) => `<g class="mk-lint">${[-1, 1].map(s => `<g transform="translate(${s * 14} 58) rotate(${s * -20})">${stroken(l, 10, () => -24, x => 22 + Math.abs(x) * .5)}</g><g transform="translate(${s * 21} 26) rotate(${s * 82})">${stroken(l, 13, x => -21 + Math.abs(x) * .5, () => 20)}</g>`).join('')}</g><path class="mk-speld" d="M-8 17H8V37H-8Z" fill="url(#bd-goud)"/>${oog(80)}`,
  // Een rozet: het lint in plooien rond een knoop.
  rozet: (l) => `<g class="mk-lint"><g transform="translate(0 62)">${stroken(l, 13, () => -18, () => 16)}</g>${Array.from({ length: 18 }, (_, i) => `<path d="M0 34L${pool(28, i * 20 - 10).split(' ').map((v, j) => n(+v + j * 34)).join(' ')}Q${pool(33, i * 20).split(' ').map((v, j) => n(+v + j * 34)).join(' ')} ${pool(28, i * 20 + 10).split(' ').map((v, j) => n(+v + j * 34)).join(' ')}Z" fill="${l[i % l.length][0]}"/>`).join('')}</g><circle class="mk-speld" cy="34" r="10" fill="url(#bd-goud)"/>${oog(80)}`,
  // Aan drie kettinkjes onder een kort lint.
  ketting: (l) => `<g class="mk-lint">${stroken(l, 28, () => 12, () => 42)}${plooi(28)}</g>${speld(33)}<path class="mk-speld" d="M-31 40H31V46H-31Z" fill="url(#bd-goud)"/><path class="mk-schakels" d="M-26 46Q-24 68 -12 84M0 46V84M26 46Q24 68 12 84"/>`,
  // Een zwaluwstaart achter de penning langs, met een gesp op het lint.
  gesp: (l) => `<g class="mk-lint">${stroken(l, 19, () => 12, x => 84 - Math.abs(x) * .2)}${plooi(19)}</g>${speld(24)}<path class="mk-speld" d="M-23 38H23V50H-23Z" fill="url(#bd-goud)"/><path class="mk-gesp" d="M-17 44H-7M7 44H17M0 40.5L3.5 44L0 47.5L-3.5 44Z"/>`,
};
// ── De modellen ──────────────────────────────────────────────────────────────
// Verwante wapens lijken op elkaar: zwaarden zijn kruisen, hamers zijn hoekig,
// bogen zijn sterren en wat vuurt heeft stralen.
export const MODEL = {
  Dagger: 'wig ruit', Shortsword: 'punt malta', Longsword: 'punt kruis', Greatsword: 'hals kruis kling', Scimitar: 'strik malta parels', Rapier: 'hals malta krans', Sickle: 'strik druppel',
  Handaxe: 'wig klaver', Battleaxe: 'stang klaver', Greataxe: 'ketting klaver stralen', Halberd: 'gesp plus kling', Glaive: 'gesp ovaal krans',
  Club: 'wig rond', Greatclub: 'stang bloem', Mace: 'punt zes', 'Light Hammer': 'wig zes', Warhammer: 'stang plus', Maul: 'ketting zes', Quarterstaff: 'gesp rond krans', Flail: 'ketting bloem', Morningstar: 'punt zon parels', 'War Pick': 'gesp spits',
  Spear: 'punt spits', Javelin: 'wig spits', Trident: 'gesp ster6 krans', Pike: 'stang schild kling', Lance: 'hals schild kroon', Whip: 'strik roos',
  Dart: 'wig ster5', Sling: 'strik rond parels', Shortbow: 'punt ster5', Longbow: 'rozet ster7 vlerken', 'Light Crossbow': 'stang ster6', 'Hand Crossbow': 'strik ster8', 'Heavy Crossbow': 'ketting ster8', Blowgun: 'rozet druppel',
  Musket: 'rozet tandwiel stralen', Pistol: 'hals tandwiel stralen',
};
// De gouden orden van je class features, op volgorde: tien achter elkaar zijn alle tien anders.
const ORDEN = ['punt ster5', 'hals malta stralen', 'rozet ster8', 'stang schild krans', 'strik roos', 'ketting zon kroon', 'gesp kruis stralen', 'wig ster6', 'hals bloem parels', 'punt schild vlerken', 'rozet plus stralen', 'ketting ster7 krans'];

/** Een klein lapje van hetzelfde lint, voor een lijst of een kop. */
export const lintje = (mastery) => `linear-gradient(90deg, ${(() => { const b = (MASTERY[mastery] || ORDE).lint, som = b.reduce((s, [, x]) => s + x, 0); let p = 0; return b.flatMap(([k, x]) => { const van = p; p += x / som * 100; return [`${k} ${n(van)}%`, `${k} ${n(p)}%`]; }).join(','); })()})`;

/**
 * De medaille. `orde` is er een voor een class feature: goud, met een icoon in plaats
 * van een wapen, en `nr` kiest het model. Met `klein` alleen de penning, voor een lijst.
 */
export function medaille({ mastery = '', wapen = '', soort = '', orde = '', nr = 0, klein = false } = {}) {
  const m = MASTERY[mastery] || ORDE, metaal = orde ? 'goud' : soort === 'Simple' ? 'koper' : 'staal';
  const [hang, vorm, tooi = ''] = (orde ? ORDEN[nr % ORDEN.length] : MODEL[wapen] || 'punt rond').split(' '), [rand, r] = VORM[vorm], maat = r * 2.37;
  const hart = orde ? `<foreignObject x="-14" y="-14" width="28" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="mk-orde-icoon">${orde}</div></foreignObject>`
    : wapen ? blauwdrukSvg(wapen, { kaal: true, af: true, klas: 'mk-relief' }).replace('<svg ', `<svg x="${n(-maat / 2)}" y="${n(-maat / 2)}" width="${n(maat)}" height="${n(maat)}" `) : '';
  return `<svg class="mk-medaille${klein ? ' mk-medaille--klein' : ''}" viewBox="${klein ? '-52 67 104 104' : '-48 0 96 164'}" aria-hidden="true">${klein ? '' : HANG[hang](m.lint)}
    <g class="mk-penning" transform="translate(0 119)"><g class="mk-tooi" fill="url(#bd-${metaal === 'goud' ? 'koper' : 'goud'})">${TOOI[tooi]()}</g><path class="mk-rand" d="${rand}" fill="url(#bd-${metaal})"/><circle r="${r}" fill="${m.email}" class="mk-email"/><circle r="${r}" class="mk-binnen"/>${hart}</g>
  </svg>`;
}
/** De afdruk in het fluweel waar nog een medaille moet komen. */
export const afdruk = (wat = '') => `<svg class="mk-medaille mk-afdruk" viewBox="-48 0 96 164" aria-hidden="true"><path d="M-27 5H27V14H22V62L0 80L-22 62V14H-27Z"/><circle cy="119" r="32"/>${wat ? `<text y="125" text-anchor="middle">${wat}</text>` : ''}</svg>`;
