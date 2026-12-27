// ════════════════════════════════════════════════════════════════════════════
//  WAT LEEFT OF DRUPT: Steel Defender, Reanimated Companion, Experimental Elixir
// ════════════════════════════════════════════════════════════════════════════
// Zelfde afspraak als geschut.js, dat dit bestand meeneemt: `maakselBouw` geeft de
// onderdelen, `FILMS` tekent wat er gebeurt als je het gebruikt. De companion is een
// bouwdoos: elke aanpassing (Bloated, Gaunt, Conduit...) verandert zijn eigen stuk, dus
// alle vijftien combinaties komen uit dezelfde functie.
export const MOD_IDS = ['conduit', 'ferocity', 'bloated', 'gaunt', 'moist'];
const COMBI = ['gewoon', ...MOD_IDS, ...MOD_IDS.flatMap((a, i) => MOD_IDS.slice(i + 1).map(b => `${a}+${b}`))];
// Elk elixer heeft zijn eigen fles en zijn eigen kleur; `open` is wat nog niet gekozen is.
export const VOCHT = { healing: '#e8394f', swiftness: '#f4c531', resilience: '#6f8fd6', boldness: '#ff7a2a', flight: '#8fe3ea', open: '#e9e3f5' };

export function maakselBouw({ n, bol, lijn, spiegel, nagels, tandrad, D, steen }) {
  const f = (d) => lijn(d, 'bd-fijn'), draad = (d) => lijn(d, 'bd-draad');
  // ── Steel Defender ── op vier poten van opzij, met de kop naar rechts; op twee benen van voren.
  const poot = (x, y, s = 1) => { const p = (a, b) => `${n(x + a * s)} ${n(y + b)}`; return lijn(`M${p(-12, -36)}Q${p(2, -46)} ${p(14, -30)}L${p(2, 22)}L${p(-10, 18)}Z`) + lijn(`M${p(-9, 16)}L${p(3, 20)}L${p(8, 54)}L${p(-1, 56)}Z`) + lijn(`M${p(-6, 54)}L${p(12, 52)}L${p(19, 64)}H${n(x - 6 * s)}Z`) + f(`M${p(3, 64)}V${n(y + 57)}M${p(10, 64)}V${n(y + 57)}`) + bol(x - 4 * s, y + 18, 5); };
  const defender = {
    'defender-vier': (r) => ({ labels: [['oog', 84, -68, 104, -104], ['ketel', -12, -58, -34, -104], ['staart', -96, -30, -126, 20]], delen: [
      D('staal', poot(-38, 34) + poot(26, 32), 0, 56), D('staal', lijn('M-60 -34Q-64 -48 -46 -48L36 -50Q56 -48 56 -28L48 6Q44 14 30 12L-44 8Q-58 4 -60 -34Z') + f('M-52 -10Q-10 4 50 -12M-20 -48V9M16 -49V11') + nagels([[-48, -38], [-26, -40], [-12, -40], [8, -41], [24, -41], [44, -40]]), 0, 0),
      D('koper', lijn('M-46 -48Q-44 -72 -14 -72Q16 -72 18 -50Z') + f('M-40 -58H12') + lijn('M-34 -70L-38 -92H-26L-24 -72Z') + lijn('M-41 -96H-23V-90H-41Z'), -14, -44), D('staal', poot(-56, 36) + poot(44, 34), -10, 64),
      D('leer', lijn('M36 -48Q40 -66 58 -72L72 -50Q60 -42 54 -24Z') + f('M42 -52L60 -40M46 -60L66 -48'), 34, -30), D('staal', lijn('M54 -62Q54 -86 78 -86L98 -80L126 -65L124 -54L96 -52L64 -46Z') + f('M98 -80L92 -66L122 -60M112 -62V-68'), 60, -26),
      D('messing', lijn('M66 -45L94 -49L122 -51L116 -38L80 -30Z') + lijn('M88 -49L91 -42L94 -49M98 -50L101 -43L104 -50M108 -50L111 -44L114 -51') + bol(70, -45, 5), 60, 26), D('messing', lijn('M56 -78L46 -102L70 -86Z') + lijn('M66 -84L64 -108L80 -87Z') + nagels([[58, -84]]), 26, -52), D('kristal', bol(84, -68, 6), 84, -10),
      D('koper', tandrad(-50, -14, 17, 12, r() * 30) + tandrad(42, -14, 15, 11, r() * 30), -40, 40), D('touw', draad('M-60 -30Q-86 -34 -92 -14Q-98 6 -114 -4') + bol(-76, -30, 3.4) + bol(-90, -18, 3.4) + bol(-99, -1, 3.4), -56, 0), D('staal', lijn('M-108 -10L-134 -20L-122 0L-130 14L-106 4Z'), -40, 24)] }),
    'defender-twee': (r) => ({ labels: [['stoomkap', 0, -84, 58, -104], ['schildarm', -88, 0, -112, -62], ['grijper', 100, 34, 118, 78]], delen: [
      D('staal', spiegel(lijn('M8 42L34 38L32 66H12Z') + lijn('M10 66H36L40 90L46 98H6Z') + f('M12 74H37M9 90H41') + bol(22, 66, 6)), 0, 52), D('staal', lijn('M-40 -52Q0 -66 40 -52Q58 -20 42 22Q30 42 0 44Q-30 42 -42 22Q-58 -20 -40 -52Z') + f('M-48 -4Q0 12 48 -4M-34 -50Q-42 -10 -26 38M34 -50Q42 -10 26 38') + nagels([[-38, -34], [38, -34], [-34, 18], [34, 18]]), 0, 0),
      D('messing', spiegel(lijn('M36 -56Q62 -72 78 -50Q82 -32 68 -26Q54 -38 40 -38Z') + f('M46 -54Q60 -62 70 -48') + nagels([[70, -36]])), 0, -42), D('staal', lijn('M-22 -62V-80Q-20 -100 0 -100Q20 -100 22 -80V-62Q0 -54 -22 -62Z') + lijn('M-24 -84H24V-72H-24Z') + f('M-14 -64V-59M-7 -62V-57M0 -61V-56M7 -62V-57M14 -64V-59'), 0, -50),
      D('kristal', bol(0, -78, 5) + lijn('M-14 -80H-8V-76H-14ZM8 -80H14V-76H8Z'), 56, -34), D('messing', bol(0, -12, 21) + nagels([[0, -30], [0, 6], [-18, -12], [18, -12]]), -60, 30), D('koper', tandrad(0, -12, 15, 12, r() * 30), 62, 20),
      D('staal', lijn('M-76 -28L-62 -26L-64 10L-80 8Z') + lijn('M-124 -30Q-100 -44 -76 -30Q-72 16 -100 42Q-128 16 -124 -30Z') + f('M-116 -24Q-100 -34 -84 -24Q-82 12 -100 32Q-118 12 -116 -24M-100 -38V40'), -54, 0), D('koper', bol(-100, 0, 8), -60, 40),
      D('staal', lijn('M66 -28L82 -28L92 6L78 10Z') + bol(86, 12, 9) + lijn('M80 18L94 14L98 24L86 30Z'), 54, -6), D('messing', lijn('M84 28Q70 40 76 62L82 58Q80 44 92 36ZM92 28Q100 42 94 66L101 62Q110 44 102 30ZM100 24Q118 30 118 52L124 46Q126 26 106 16Z'), 60, 34)] }),
  };
  // ── Reanimated Companion ── van voren. `b` is de buik, `d` hoe dik een arm of been is.
  const companion = (mods) => (r) => {
    const heeft = (m) => mods.includes(m), dik = heeft('bloated'), mager = heeft('gaunt'), nat = heeft('moist'), b = dik ? 60 : mager ? 27 : 40, d = mager ? 6.5 : 11, y = mager ? -10 : 0;
    const naad = (x1, y1, x2, y2, t = 5) => f(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}` + Array.from({ length: t }, (_, i) => { const k = (i + .5) / t, x = x1 + (x2 - x1) * k, z = y1 + (y2 - y1) * k, l = Math.hypot(x2 - x1, y2 - y1), px = -(y2 - y1) / l * 4, py = (x2 - x1) / l * 4; return `M${n(x - px)} ${n(z - py)}L${n(x + px)} ${n(z + py)}`; }).join(''));
    const been = lijn(`M${n(b * .5 - d)} 40L${n(b * .5 + d)} 38L${n(b * .5 + d * .8 + 2)} 88H${n(b * .5 - d * .8)}Z`) + lijn(`M${n(b * .5 - d)} 86H${n(b * .5 + d + 2)}L${n(b * .5 + d + 13)} 98H${n(b * .5 - d)}Z`);
    const hx = b + 34 + (mager ? 8 : 0), hy = mager ? 48 : 30;   // waar zijn hand hangt
    const arm = lijn(`M${b * .72 + 4} ${-48 + y * .3}Q${b + 20} -48 ${n(hx - 6)} -10L${n(hx + d * .7)} ${hy - 6}L${n(hx - d * 1.1)} ${hy - 2}Q${n(hx - 16 - d * .4)} -8 ${n(b * .78)} ${n(-30 + d * .5)}Z`);
    const hand = heeft('ferocity') ? '' : lijn(`M${n(hx - 9)} ${hy - 4}Q${hx} ${hy - 9} ${hx + 9} ${hy - 4}L${hx + 12} ${hy + 17}L${hx + 7} ${hy + 17}L${hx + 6} ${hy + 9}L${hx + 4} ${hy + 21}H${hx - 1}L${hx - 1} ${hy + 10}L${hx - 5} ${hy + 19}H${hx - 10}Z`);
    const klauw = `M${hx - 12} ${hy - 6}H${hx + 12}L${hx + 11} ${hy + 5}H${hx - 11}Z`, mes = [-9, 0, 9].map(x => `M${hx + x - 3} ${hy + 5}H${hx + x + 4}Q${hx + x + 7} ${hy + 24} ${hx + x - 5} ${hy + 36}Q${hx + x} ${hy + 18} ${hx + x - 3} ${hy + 5}Z`).join('');
    const spoel = (x) => lijn(`M${x - 6} -40L${x - 5} -88H${x + 5}L${x + 7} -40Z`) + [-63, -69, -75, -81].map(q => draad(`M${x - 8} ${q}Q${x} ${q + 4} ${x + 8} ${q - 1}`)).join('') + bol(x, -94, 7);
    return { labels: [['hersenstolp', 10, -98, 60, -108], ['hart', 0, -20, -(b + 62), -72], ['hechting', b * .5, 24, b + 52, 74]], delen: [
      D('huid', spiegel(been), 0, 48), ...(nat ? [D('glas', spiegel(lijn(`M${b * .62} -52Q${b + 26} -84 ${b + 20} -34Q${b + 12} -10 ${b * .84} -14Z`) + bol(b + 6, -48, 4, 'bd-fijn') + bol(b + 10, -34, 2.6, 'bd-fijn')), 0, -50)] : []), D('huid', spiegel(arm + hand), -50, 0),
      D('huid', dik ? lijn('M-34 -54Q0 -44 34 -54Q56 -30 64 6Q62 46 0 50Q-62 46 -64 6Q-56 -30 -34 -54Z') + f('M-3 34Q0 38 3 34M-50 18Q-20 34 0 30') : lijn(`M${-b * .8} -54Q0 -46 ${b * .8} -54L${b} -36L${b * .74} 8L${b * .82} 44Q0 52 ${-b * .82} 44L${-b * .74} 8L${-b} -36Z`) + (mager ? f([-34, -25, -7, 2].map(q => `M-22 ${q}Q-10 ${q + 6} -4 ${q + 1}M22 ${q}Q10 ${q + 6} 4 ${q + 1}`).join('')) : '') + '', 0, 0),
      D('touw', naad(-b * .74, 6 + (dik ? 12 : 0), b * .5, 30, 7) + naad(b * .5, -48, b * .3, -6, 4) + draad(`M${-b * .82} 40Q0 50 ${b * .82} 40`), 0, 60), D('huid', lijn('M-20 -84Q-22 -70 -16 -58L-9 -50H9L16 -58Q22 -70 20 -84Z') + f('M-10 -59Q0 -55 11 -61M-7 -61V-55M-1 -60V-54M5 -61V-55M-2 -72L1 -67L4 -68') + naad(6, -83, 15, -66, 3), 0, -48), D('glas', lijn('M-20 -84Q-22 -106 0 -106Q22 -106 20 -84Z') + f('M-12 -88Q-15 -97 -7 -97Q-3 -103 2 -98Q10 -101 10 -94Q15 -88 9 -87M-6 -92Q0 -88 4 -93M-14 -92Q-12 -101 -4 -103'), 0, -70),
      D('kristal', bol(-9, -75, 4.4) + bol(8, -76, 2.6), 50, -44), D('messing', lijn('M-22 -87H22V-81H-22Z') + bol(-9, -75, 7.5, 'bd-fijn') + bol(-9, -75, 8.5, 'bd-draad') + nagels([[-16, -84], [0, -84], [16, -84]]), -56, -34), D('koper', spiegel(draad('M20 -84Q32 -84 30 -70Q28 -58 38 -50')) + spiegel(bol(20, -84, 3.4)), 46, -30), D('messing', bol(0, -20, 15) + nagels([[0, -33], [0, -7], [-13, -20], [13, -20]]) + lijn(`M-13 -26L${-b * .8} -40V-34L-14 -19ZM13 -26L${b * .8} -40V-34L14 -19Z`), -64, 24), D('kristal', steen(0, -20, 7, 9), 64, 24),
      ...(heeft('conduit') ? [D('koper', spiegel(spoel(b * .8 + 14)), 0, -40)] : []), ...(heeft('ferocity') ? [D('staal', spiegel(lijn(klauw) + lijn(mes)), 0, 44)] : []), ...(nat ? [D('glas', spiegel([[b * .3, 60], [hx - 4, hy + 32], [b * .8, 74]].map(([x, q]) => lijn(`M${n(x)} ${q}Q${n(x + 6)} ${q + 10} ${n(x)} ${q + 13}Q${n(x - 6)} ${q + 10} ${n(x)} ${q}Z`)).join('')), 0, 62)] : []),
      D('koper', tandrad(dik ? -34 : -b * .5, 24, 9, 9, r() * 30), -70, 40)] };
  };
  // ── Experimental Elixir ── de opstelling is steeds dezelfde; de fles, de stop en het vocht niet.
  const FLES = {
    healing: ['M-9 -46H9V-26Q44 -14 44 22Q44 56 0 56Q-44 56 -44 22Q-44 -14 -9 -26Z', 'M-41 14Q-20 6 0 14Q20 22 41 12Q46 53 0 53Q-46 53 -41 14Z', () => lijn('M0 -52Q-24 -68 -16 -80Q-8 -90 0 -78Q8 -90 16 -80Q24 -68 0 -52Z')],
    swiftness: ['M-8 -62H8L10 -18Q24 0 24 24V46Q24 56 0 56Q-24 56 -24 46V24Q-24 0 -10 -18Z', 'M-22 12Q-8 4 4 12Q14 18 22 10V46Q22 53 0 53Q-22 53 -22 46Z', () => spiegel(lijn('M3 -66Q22 -98 52 -92Q46 -84 38 -82Q44 -78 36 -74Q30 -72 24 -72Q24 -66 3 -64Z') + f('M10 -70Q24 -86 42 -88')) + lijn('M-6 -72H6V-60H-6Z')],
    resilience: ['M-12 -42H12V-28H38Q42 -28 42 -24V52Q42 56 38 56H-38Q-42 56 -42 52V-24Q-42 -28 -38 -28H-12Z', 'M-39 2Q-20 -6 0 2Q20 10 39 0V53H-39Z', () => lijn('M-15 -46H15V-66L0 -74L-15 -66Z') + f('M-8 -50V-62M0 -50V-66M8 -50V-62')],
    boldness: ['M-10 -44H10V-24L48 48Q52 56 42 56H-42Q-52 56 -48 48L-10 -24Z', 'M-26 12Q-10 4 4 12Q16 18 27 10L46 48Q48 53 42 53H-42Q-48 53 -46 48Z', () => lijn('M0 -92Q18 -72 12 -58Q8 -46 0 -46Q-8 -46 -12 -58Q-15 -68 -6 -74Q-4 -82 0 -92Z') + f('M0 -72Q6 -62 0 -52Q-6 -60 0 -72Z')],
    flight: ['M-7 -52H7V-38Q34 -34 34 -2Q34 26 12 38L16 56H-16L-12 38Q-34 26 -34 -2Q-34 -34 -7 -38Z', 'M-32 -10Q-14 -18 0 -10Q16 -2 32 -12Q36 22 10 36L13 53H-13L-10 36Q-36 22 -32 -10Z', () => lijn('M-2 -54Q-8 -84 18 -102Q28 -74 4 -54Z') + f('M1 -56Q4 -80 17 -98M4 -70L15 -76M5 -78L17 -86M2 -72L-1 -80')],
    open: ['M-10 -46H10V-22L42 46Q46 56 36 56H-36Q-46 56 -42 46L-10 -22Z', 'M-29 20Q-12 12 2 20Q16 26 29 18L40 46Q42 53 36 53H-36Q-42 53 -40 46Z', () => lijn('M-9 -62H9L11 -44H-11Z') + f('M-10 -54H10')],
  };
  const elixer = (k) => (r) => { const [fles, vocht, stop] = FLES[k]; return { labels: [['kolf', 6, -2, 62, -44], ['brander', 0, 86, 66, 104], ['koelspiraal', -84, -30, -108, -78]], delen: [
    D('messing', lijn('M-62 58H62V65H-62Z') + lijn('M-58 65H-50L-56 100H-66ZM50 65H58L66 100H56Z') + nagels([[-54, 61.5], [54, 61.5]]), 0, 44), D('koper', lijn('M-16 100Q-18 86 -8 84V76H8V84Q18 86 16 100Z') + f('M-10 90H10') + lijn('M12 88H26V93H14Z'), 46, 40),
    D('glas', lijn(fles) + f(k === 'flight' ? 'M-26 -6Q-24 -24 -12 -30' : k === 'swiftness' ? 'M-18 40V26Q-17 10 -10 0' : 'M-32 40Q-32 14 -16 -6'), 0, -10), D('kristal', `<path class="bd-vocht" style="--vocht:${VOCHT[k]}" d="${vocht}"/>` + [[-14, 34, 4], [8, 28, 3], [16, 42, 5], [-4, 45, 2.6]].map(([x, y, s]) => bol(x, y, s, 'bd-fijn')).join(''), 0, 74),
    D(k === 'open' ? 'hout' : k === 'flight' ? 'stof' : k === 'boldness' ? 'koper' : 'messing', stop(), 0, -40), D('koper', [0, 1, 2, 3].map(i => draad(`M-103 ${-48 + i * 17}a15 7 0 1 0 30 0a15 7 0 1 0 -30 0`)).join('') + draad('M-88 -56V-76H-40M-73 4Q-70 28 -84 40'), -40, -20), D('glas', lijn('M-108 -62H-68V14Q-68 24 -88 24Q-108 24 -108 14Z'), -46, 22),
    D('messing', tandrad(84, 26, 15, 11, r() * 30) + lijn('M80 40H88V100H80Z'), 48, 0), D('leer', lijn('M70 -18H98V6Q84 16 70 6Z') + f('M75 -10H93M75 -3H88'), 44, -34)] }; };
  return { ...defender, ...Object.fromEntries(COMBI.map(k => [`companion-${k}`, companion(k.split('+'))])), ...Object.fromEntries(Object.keys(FLES).map(k => [`elixer-${k}`, elixer(k)])) };
}
const vast = (s) => s.replace(/\+/g, '\\+');
/** Welke tekening hoort bij deze naam? De langste combinatie eerst. */
export const MAAKSELS = [['vier', 'twee'].map(v => [`defender-${v}`, new RegExp(`steel defender.*${v}`)]), [...COMBI].sort((a, b) => b.length - a.length).map(k => [`companion-${k}`, new RegExp(`reanimated companion.*\\(${vast(k)}\\)`)]),
  Object.keys(VOCHT).map(k => [`elixer-${k}`, new RegExp(`experimental elixir.*${k}`)]), [['defender-vier', /steel defender/], ['companion-gewoon', /reanimated companion/], ['elixer-open', /experimental elixir/]]].flat();

// ── De films ─────────────────────────────────────────────────────────────────
const rij = (a, f) => Array.from({ length: a }, (_, i) => f(i)).join(''), z = (x) => Math.round(x * 10) / 10;
const tand = (x, y, op, a = 5) => { let d = `M${x} ${y}`; for (let i = 0; i < a; i++) d += `l6 ${op * 20}l6 ${-op * 20}`; return `${d}v${-op * 12}q${-a * 6} ${-op * 12} ${-a * 12} 0Z`; };
const krassen = (x, y, kl) => rij(3, i => `<path class="vf-kras ${kl}" pathLength="100" d="M${x + 26 + i * 19} ${y - 48 + i * 3}Q${x + 14 + i * 19} ${y} ${x - 14 + i * 19} ${y + 48 + i * 3}" style="--t:${120 + i * 70}ms"/>`);
export const FILMS = {
  beet:     () => `<path class="vf-kaak" d="${tand(112, -96, 1)}" style="--y:26px"/><path class="vf-kaak" d="${tand(112, -8, -1)}" style="--y:-26px"/>${rij(3, i => `<circle class="vf-ring" cx="142" cy="-52" r="24" style="--t:${330 + i * 90}ms"/>`)}`,
  uithaal:  () => `${krassen(128, 40, 'vf-kras--force')}${rij(2, i => `<circle class="vf-ring" cx="146" cy="40" r="24" style="--t:${380 + i * 100}ms"/>`)}`,
  klauw:    () => `${krassen(96, 34, 'vf-kras--dood')}${rij(9, i => `<circle class="vf-walm" cx="${106 + i * 13 % 34}" cy="${40 - i * 17 % 50}" r="${7 + i * 5 % 7}" style="--x:${z(Math.cos(i * 2.4) * 34)}px;--y:${-26 - i * 4}px;--t:${280 + i * 60}ms"/>`)}`,
  repareer: () => `${rij(16, i => `<circle class="vf-vonk" cx="${-40 + i * 37 % 96}" cy="${-34 + i * 23 % 62}" r="2.6" style="--x:${z(Math.cos(i * 2.4) * 44)}px;--y:${z(Math.sin(i * 2.4) * 30 + 26)}px;--t:${(i % 4) * 260 + i * 14}ms"/>`)}${rij(9, i => `<path class="vf-plus" d="M-5 0H5M0 -5V5" style="--x:${z(Math.cos(i * 2.4) * (30 + i * 8))}px;--y:${z(Math.sin(i * 2.4) * (24 + i * 5) + 10)}px;--t:${420 + i * 100}ms"/>`)}`,
  afweer:   () => `<path class="vf-pijl" d="M190 -86L128 -34" />${rij(3, i => `<path class="vf-golf" d="M${112 + i * 7} -72Q${148 + i * 9} -24 ${112 + i * 7} 26" style="--x:16px;--t:${260 + i * 110}ms;transform-origin:112px -22px"/>`)}${rij(8, i => `<circle class="vf-vonk" cx="126" cy="-34" r="2.6" style="--x:${z(24 + Math.cos(i) * 40)}px;--y:${z(Math.sin(i * 2.4) * 56)}px;--t:${270 + i * 12}ms"/>`)}`,
  jolt:     () => `${rij(3, i => `<circle class="vf-ring vf-ring--groot" cx="0" cy="-10" r="60" style="--t:${i * 160}ms"/>`)}${rij(10, i => { const h = i * Math.PI / 5; return `<path class="vf-straal" d="M${z(Math.cos(h) * 30)} ${z(-10 + Math.sin(h) * 24)}L${z(Math.cos(h) * 150)} ${z(-10 + Math.sin(h) * 104)}" pathLength="100" style="--t:${120 + (i % 5) * 60}ms"/>`; })}`,
  uiteen:   () => `${rij(4, i => `<circle class="vf-ring vf-ring--dood" cx="0" cy="-10" r="70" style="--t:${i * 120}ms"/>`)}${rij(26, i => `<circle class="vf-walm" cx="0" cy="-10" r="${9 + i * 5 % 13}" style="--x:${z(Math.cos(i * 2.4) * (56 + i * 4))}px;--y:${z(Math.sin(i * 2.4) * (44 + i * 3))}px;--t:${i * 18}ms"/>`)}`,
  slok:     () => `${rij(22, i => `<circle class="vf-bel" cx="${-26 + i * 31 % 54}" cy="${-20 + i * 11 % 40}" r="${3 + i * 3 % 7}" style="--x:${z(Math.sin(i * 1.9) * 38)}px;--y:${-90 - i * 7 % 50}px;--t:${i * 62}ms"/>`)}`,
};
