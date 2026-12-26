// ════════════════════════════════════════════════════════════════════════════
//  DE MEDAILLE EN DE OEFENPOP: twee tekeningen voor de medaillekast
// ════════════════════════════════════════════════════════════════════════════
// Een medaille zegt in één oogopslag twee dingen. Het lint is de mastery: elke
// property heeft zijn eigen kleuren én zijn eigen streeppatroon, zodat je ze ook
// uit elkaar houdt als je kleuren slecht ziet. De penning is het wapen, in
// reliëf uit dezelfde tekening als op de werkbank: brons voor Simple, zilver
// voor Martial.
import { blauwdrukSvg } from './blauwdruk.js?v=3';

const n = (x) => Math.round(x * 10) / 10;
// Lint: banen van links naar rechts als [kleur, breedte]. Vorm: de rand van de penning.
export const MASTERY = {
  Cleave: { lint: [['#8f1d1d', 3], ['#f0cf7c', 1], ['#8f1d1d', 3]], email: '#8f1d1d', vorm: 'kruis' },
  Graze:  { lint: [['#e9e4d2', 1], ['#4f5d3a', 1], ['#e9e4d2', 1], ['#4f5d3a', 1], ['#e9e4d2', 1]], email: '#4f5d3a', vorm: 'zon' },
  Nick:   { lint: [['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1], ['#1d1a16', 1], ['#e2b62f', 1]], email: '#2a2620', vorm: 'ster6' },
  Push:   { lint: [['#1f4f8b', 2], ['#f4f1e6', 3], ['#1f4f8b', 2]], email: '#1f4f8b', vorm: 'schild' },
  Sap:    { lint: [['#54307a', 5], ['#d9c5ee', 1], ['#54307a', 1]], email: '#54307a', vorm: 'rond' },
  Slow:   { lint: [['#14625f', 1], ['#a8dcd2', 3], ['#14625f', 1]], email: '#14625f', vorm: 'acht' },
  Topple: { lint: [['#c2611b', 3], ['#3d2412', 3]], email: '#8a4210', vorm: 'ster5' },
  Vex:    { lint: [['#2d6b34', 2], ['#c9302c', 1], ['#f4f1e6', 1], ['#c9302c', 1], ['#2d6b34', 2]], email: '#2d6b34', vorm: 'ster8' },
};
const ORDE = { lint: [['#7a1620', 2], ['#e0ae3c', 1], ['#7a1620', 2]], email: '#7a1620', vorm: 'ster5' };

const punten = (aantal, buiten, binnen, draai = -90) => `M${Array.from({ length: aantal * 2 }, (_, i) => { const h = (draai + i * 180 / aantal) * Math.PI / 180, r = i % 2 ? binnen : buiten; return `${n(r * Math.cos(h))} ${n(r * Math.sin(h))}`; }).join('L')}Z`;
const VORM = {
  rond: 'M0 -33A33 33 0 1 1 -.1 -33Z', acht: punten(4, 35, 35, -112.5), zon: punten(16, 36, 30), ster5: punten(5, 40, 25), ster6: punten(6, 38, 27), ster8: punten(8, 39, 28),
  schild: 'M0 -35Q16 -29 31 -30Q35 8 0 38Q-35 8 -31 -30Q-16 -29 0 -35Z',
  kruis: 'M-9 -18Q-13 -30 -18 -38Q0 -33 18 -38Q13 -30 9 -18L18 -9Q30 -13 38 -18Q33 0 38 18Q30 13 18 9L9 18Q13 30 18 38Q0 33 -18 38Q-13 30 -9 18L-18 9Q-30 13 -38 18Q-33 0 -38 -18Q-30 -13 -18 -9Z',
};
// Het lint loopt onderaan in een punt. Elke baan wordt een strook die daar mee afbuigt.
const lint = (banen) => {
  const som = banen.reduce((s, [, b]) => s + b, 0), diep = (x) => 62 + 18 * (1 - Math.abs(x) / 22); let x = -22;
  return banen.map(([k, b]) => { const a = x, z = x + b * 44 / som; x = z; const knik = a < 0 && z > 0 ? `L0 ${diep(0)}` : ''; return `<path d="M${n(a)} 12H${n(z)}V${n(diep(z))}${knik}L${n(a)} ${n(diep(a))}Z" fill="${k}"/>`; }).join('');
};
/** Een klein lapje van hetzelfde lint, voor een lijst of een kop. */
export const lintje = (mastery) => `linear-gradient(90deg, ${(() => { const b = (MASTERY[mastery] || ORDE).lint, som = b.reduce((s, [, x]) => s + x, 0); let p = 0; return b.flatMap(([k, x]) => { const van = p; p += x / som * 100; return [`${k} ${n(van)}%`, `${k} ${n(p)}%`]; }).join(','); })()})`;

/** De medaille. `orde` is er een voor een class feature: goud, met een icoon in plaats van een wapen. */
export function medaille({ mastery = '', wapen = '', soort = '', orde = '' } = {}) {
  const m = MASTERY[mastery] || ORDE, metaal = orde ? 'goud' : soort === 'Simple' ? 'koper' : 'staal';
  const hart = orde ? `<foreignObject x="-14" y="-14" width="28" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="mk-orde-icoon">${orde}</div></foreignObject>`
    : wapen ? blauwdrukSvg(wapen, { kaal: true, af: true, klas: 'mk-relief' }).replace('<svg ', '<svg x="-29" y="-29" width="58" height="58" ') : '';
  return `<svg class="mk-medaille" viewBox="-48 0 96 160" aria-hidden="true">
    <g class="mk-lint">${lint(m.lint)}<path class="mk-lint-plooi" d="M-22 12H22V18H-22Z"/></g>
    <path class="mk-speld" d="M-27 5H27Q30 9 27 14H-27Q-30 9 -27 5Z" fill="url(#bd-goud)"/>
    <circle class="mk-oog" cy="80" r="5"/>
    <g class="mk-penning" transform="translate(0 119)"><path class="mk-rand" d="${VORM[m.vorm]}" fill="url(#bd-${metaal})"/><circle r="${m.vorm === 'kruis' ? 19 : 24.5}" fill="${m.email}" class="mk-email"/><circle r="${m.vorm === 'kruis' ? 19 : 24.5}" class="mk-binnen"/>${hart}</g>
  </svg>`;
}
/** De afdruk in het fluweel waar nog een medaille moet komen. */
export const afdruk = (wat = '') => `<svg class="mk-medaille mk-afdruk" viewBox="-48 0 96 160" aria-hidden="true"><path d="M-27 5H27V14H22V62L0 80L-22 62V14H-27Z"/><circle cy="119" r="32"/>${wat ? `<text y="125" text-anchor="middle">${wat}</text>` : ''}</svg>`;

// ── De oefenpop ──────────────────────────────────────────────────────────────
// Hoe een wapen beweegt: zwaaien, steken, gooien of schieten. De tekening staat
// rechtop, dus wat schiet of steekt draait een kwartslag.
const STEKEN = /^(spear|pike|lance|rapier|trident)$/i, GOOIEN = /^(dart|javelin)$/i, KANTEL = /crossbow|blowgun/i, SPIEGEL = /^(pistol|musket)$/i;
const manier = (w) => (GOOIEN.test(w.naam) ? 'gooi' : STEKEN.test(w.naam) ? 'steek' : w.afstand && !/sling/i.test(w.naam) ? 'schiet' : 'zwaai');
const pop = (x, k) => `<g class="mk-pop ${k}" style="transform-origin:${x}px 112px"><path class="mk-hout" d="M${x - 4} 64H${x + 4}V110H${x - 4}ZM${x - 20} 106H${x + 20}V112H${x - 20}Z"/><path class="mk-hout" d="M${x - 29} 53H${x + 29}V59H${x - 29}Z"/>
  <path class="mk-stro" d="M${x - 14} 46Q${x} 40 ${x + 14} 46Q${x + 19} 68 ${x + 13} 88Q${x} 94 ${x - 13} 88Q${x - 19} 68 ${x - 14} 46Z"/><circle class="mk-roos" cx="${x}" cy="68" r="10"/><circle class="mk-roos-hart" cx="${x}" cy="68" r="4"/>
  <circle class="mk-stro" cx="${x}" cy="31" r="12"/><path class="mk-naad" d="M${x - 7} 28L${x - 3} 32M${x - 3} 28L${x - 7} 32M${x + 3} 28L${x + 7} 32M${x + 7} 28L${x + 3} 32M${x - 5} 38H${x + 5}M${x - 9} 44Q${x} 47 ${x + 9} 44"/></g>`;
export function popSvg(w, mastery = w.mastery) {
  const m = manier(w), twee = mastery === 'Cleave', x = twee ? 186 : 200, draai = SPIEGEL.test(w.naam) ? ' scale(-1 1)' : KANTEL.test(w.naam) || m === 'steek' || m === 'gooi' ? ' rotate(90)' : m === 'zwaai' && !w.afstand ? ' translate(0 -60)' : '';
  const teken = blauwdrukSvg(w.naam, { kaal: true, af: true, klas: 'mk-ding' }).replace('<svg ', '<svg x="-132" y="-108" width="264" height="216" ');
  return `<svg class="mk-toneel" viewBox="0 0 320 126" data-manier="${m}" data-mastery="${mastery}" role="img" aria-label="Een oefenpop laat zien wat ${mastery} doet">
    <path class="mk-grond" d="M10 113Q80 110 160 113T310 112"/>
    <path class="mk-meet" d="M${x} 121H${x + 62}M${x} 118V124M${x + 62} 118V124"/>
    ${pop(x, 'mk-pop--een')}${twee ? pop(256, 'mk-pop--twee') : ''}
    ${mastery === 'Sap' ? `<g class="mk-zwaardje" style="transform-origin:${x - 29}px 56px"><path class="mk-hout" d="M${x - 31} 60L${x - 33} 18L${x - 29} 12L${x - 25} 18L${x - 27} 60ZM${x - 36} 50H${x - 22}V54H${x - 36}Z"/></g>` : ''}
    ${mastery === 'Slow' ? `<g class="mk-kluister"><path class="mk-ketting" d="M${x - 14} 106Q${x - 28} 98 ${x - 38} 105"/><circle cx="${x - 45}" cy="104" r="9"/></g>` : ''}
    ${mastery === 'Vex' ? `<g class="mk-doel" style="transform-origin:${x}px 64px"><circle cx="${x}" cy="64" r="32"/><path d="M${x - 42} 64H${x - 22}M${x + 22} 64H${x + 42}M${x} 22V42M${x} 86V106"/></g>` : ''}
    <g class="mk-duizel" style="transform-origin:${x}px 12px">${[-13, 0, 13].map((d, i) => `<path d="M${x + d} ${i % 2 ? 6 : 11}l2 4l4 .5l-3 3l1 4l-4 -2l-4 2l1 -4l-3 -3l4 -.5Z"/>`).join('')}</g>
    <g class="mk-strootjes">${Array.from({ length: 9 }, (_, i) => `<path d="M${x - 12} 64l${n(7 * Math.cos(i))} ${n(7 * Math.sin(i))}" style="--x:${n(26 * Math.cos(i * .7 - 2.2))}px;--y:${n(-30 + 34 * Math.sin(i * 1.9))}px;--d:${i * 40}deg"/>`).join('')}</g>
    <path class="mk-pijl" d="M${m === 'gooi' ? 60 : 104} 60h20l-4 -3m4 3l-4 3"/>
    <g transform="translate(${m === 'zwaai' ? (twee ? 124 : 132) : m === 'steek' ? 78 : 62} ${m === 'zwaai' ? 92 : 62})"><g class="mk-arm"><g transform="scale(.42)${draai}">${teken}</g></g></g>
    <text class="mk-uitkomst" x="${m === 'schiet' ? 134 : 66}" y="${m === 'schiet' ? 16 : 22}" text-anchor="middle"></text>
  </svg>`;
}
export const UITKOMST = { Cleave: 'Nog een doelwit', Graze: 'Mis, toch schade', Nick: 'Twee keer', Push: '10 feet weg', Sap: 'Disadvantage', Slow: 'Speed −10 feet', Topple: 'Prone', Vex: 'Advantage' };

/**
 * Speel de slag. Geeft een stopknop terug. Alles gaat over de Web Animations API:
 * een animatie met `fill: forwards` houdt de pop waar hij belandde tot we haar
 * weggooien, dus opnieuw spelen begint vanzelf bij een rechtopstaande pop.
 */
export function speelPop(svg, klank = () => {}) {
  const m = svg.dataset.mastery, hoe = svg.dataset.manier, rustig = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, tijden = [], films = [];
  const $ = (k) => svg.querySelector(k), op = (ms, f) => tijden.push(setTimeout(f, rustig ? 0 : ms));
  const film = (el, frames, duur, meer = {}) => { if (el) films.push(el.animate(frames, { duration: rustig ? 1 : duur, fill: 'forwards', easing: 'ease-out', ...meer, ...(rustig ? { iterations: 1 } : {}) })); };
  const een = $('.mk-pop--een'), arm = $('.mk-arm'), tekst = $('.mk-uitkomst'); tekst.textContent = UITKOMST[m] || '';
  const tr = (...t) => t.map(x => ({ transform: x }));
  // De slag zelf: `RAAK` milliseconden na het begin komt hij aan.
  const RAAK = 430, slaan = (t, verder = 78, terug = 0) => op(t, () => {
    klank(hoe === 'schiet' ? 'schot' : 'zwiep', { op: hoe === 'schiet' ? .3 : .16 });
    if (hoe === 'zwaai') film(arm, tr(`rotate(${terug}deg)`, 'rotate(-48deg)', `rotate(${verder}deg)`), 520, { easing: 'cubic-bezier(.5, 0, .8, .6)' });
    if (hoe === 'steek') film(arm, tr('translateX(0)', 'translateX(-26px)', 'translateX(48px)'), 520, { easing: 'cubic-bezier(.5, 0, .8, .6)' });
    if (hoe === 'gooi') film(arm, tr('translateX(0) rotate(0deg)', 'translateX(-24px) rotate(-8deg)', `translateX(${m === 'Graze' ? 150 : 92}px) rotate(4deg)`), 520, { easing: 'cubic-bezier(.5, 0, .8, .6)' });
    if (hoe === 'schiet') { film(arm, tr('translateX(0)', 'translateX(0)', 'translateX(-9px)', 'translateX(0)'), 520); film($('.mk-pijl'), [{ opacity: 0, transform: 'translateX(0)' }, { opacity: 1, transform: 'translateX(0)', offset: .62 }, { opacity: 1, transform: 'translateX(70px)' }], RAAK); }
  });
  const raak = (el = een, t = 0) => op(t, () => { klank('stro'); film(el, tr('rotate(0)', 'rotate(9deg)', 'rotate(-6deg)', 'rotate(3deg)', 'rotate(0)'), 520); });
  const stro = (t, aantal = 9) => op(t, () => [...svg.querySelectorAll('.mk-strootjes path')].slice(0, aantal).forEach((p, i) => film(p, [{ opacity: 1, transform: 'none' }, { opacity: 1, offset: .5 }, { opacity: 0, transform: `translate(var(--x), calc(var(--y) + 44px)) rotate(var(--d))` }], 700 + i * 40)));
  const zeg = (t) => op(t, () => film(tekst, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 260));
  ({
    Cleave: () => { slaan(0, 60); raak(een, RAAK); stro(RAAK); op(RAAK + 90, () => film(arm, tr('translateX(0) rotate(60deg)', 'translateX(62px) rotate(84deg)'), 260)); raak($('.mk-pop--twee'), RAAK + 330); zeg(RAAK + 330); },
    Graze: () => { slaan(0, 96); op(RAAK - 60, () => { klank('schram'); film(een, tr('none', 'translateX(7px) rotate(5deg)', 'none'), 520); }); stro(RAAK, 3); zeg(RAAK + 120); },
    Nick: () => { slaan(0, 74); raak(een, RAAK); slaan(RAAK + 80, 78, 74); raak(een, RAAK * 2 + 80); stro(RAAK * 2 + 80); zeg(RAAK * 2 + 80); },
    Push: () => { slaan(0); stro(RAAK, 5); op(RAAK, () => { klank('stro'); klank('schuif', { op: .05 }); if (hoe === 'schiet') film($('.mk-pijl'), [{ opacity: 1, transform: 'translateX(70px)' }, { opacity: 1, transform: 'translate(100px, -3px)' }, { opacity: 1, transform: 'translateX(132px)' }], 640, { easing: 'cubic-bezier(.1, .7, .3, 1)' }); film(een, tr('none', 'translateX(30px) rotate(7deg)', 'translateX(62px) rotate(0)'), 640, { easing: 'cubic-bezier(.1, .7, .3, 1)' }); film($('.mk-meet'), [{ opacity: 0 }, { opacity: 1 }], 400, { delay: rustig ? 0 : 420 }); }); zeg(RAAK + 380); },
    Sap: () => { slaan(0); raak(een, RAAK); op(RAAK, () => { film($('.mk-zwaardje'), tr('none', 'rotate(-30deg)', 'rotate(-128deg)', 'rotate(-112deg)', 'rotate(-118deg)'), 700); film($('.mk-duizel'), [{ opacity: 1, transform: 'scaleX(1)' }, { opacity: 1, transform: 'scaleX(-1)' }, { opacity: 1, transform: 'scaleX(1)' }], 900, { iterations: 3, easing: 'linear' }); }); op(RAAK + 260, () => klank('duizel')); zeg(RAAK + 300); },
    Slow: () => { slaan(0); raak(een, RAAK); stro(RAAK, 4); op(RAAK + 200, () => { klank('ketting'); film($('.mk-kluister'), [{ opacity: 0, transform: 'translateY(-40px)' }, { opacity: 1, transform: 'none' }], 300, { easing: 'cubic-bezier(.5, 0, 1, .8)' }); film(een, tr('none', 'translateX(12px) rotate(3deg)', 'translateX(16px)'), 1700, { delay: rustig ? 0 : 420, easing: 'steps(5)' }); }); zeg(RAAK + 420); },
    Topple: () => { slaan(0); stro(RAAK); op(RAAK, () => { klank('stro'); film(een, tr('none', 'rotate(20deg)', 'rotate(88deg)', 'rotate(80deg)', 'rotate(87deg)'), 760, { easing: 'cubic-bezier(.4, 0, .7, 1)' }); }); op(RAAK + 430, () => klank('val')); zeg(RAAK + 460); },
    Vex: () => { slaan(0); raak(een, RAAK); stro(RAAK, 4); op(RAAK + 320, () => { klank('doel'); film($('.mk-doel'), [{ opacity: 0, transform: 'scale(2.2) rotate(90deg)' }, { opacity: 1, transform: 'scale(.92) rotate(0)' }, { opacity: 1, transform: 'none' }], 420); }); zeg(RAAK + 420); },
  })[m]?.();
  return () => { tijden.forEach(clearTimeout); films.forEach(f => f.cancel()); };
}
