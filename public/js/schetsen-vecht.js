// De schetsen van wie met wapens vecht: Barbarian, Fighter, Monk, Rogue, Paladin, Ranger en Blood Hunter. Wat elk stuk gereedschap doet staat in
// `schetspapier.js`; hoe je er een kiest en afspeelt in `schetsen.js`. Een naam met een
// # erin is een tweede feature met dezelfde naam, bij een andere class.
import { baan, figuur, GROND, knip, meng, rond } from './schets.js?v=10';
import { A, DING, H, S, banden, bandenKlank, boek, boekKlank, boogje, eerst, eerstKlank, erbij, erbijKlank, golf, helder, helderKlank, hervul, hervulKlank, houw, keuze, keuzeKlank, klappen, licht, lijst, lijstKlank, loop, meer, meerKlank, om, ren, ritme, sluip, staven, stavenKlank, terug, uitleg, vechter, verjaag, weerstand, weerstandKlank, worp, worpKlank } from './schetspapier.js?v=11';

export const VECHT = {
  // Barbarian
  'Rage': S('Barbarian', 4.9, [[A + .1, 'brul'], [A + .9, 'stro']], (p) => {
    const b = A + .2; p.grond(); const w = p.pop({ x: (t) => 140 + (t > b ? Math.sin(t * 45) * 1.3 : 0), q: [[0, H.sta], [A, H.sta], [b, H.brul]], kop: [[0, 'gewoon'], [A, 'boos']] });
    p.stralen(w.kop[0], w.kop[1], 15, 27, b, { n: 9, soort: 'rood', a: 180, b: 360 }); for (let i = 0; i < 2; i++) p.schicht([330, 60 + i * 14], [w.x + 14, 78 + i * 12], b + .6 + i * .18, .2, 'ketst');
    p.zeg('+ damage', 62, 46, b + 1.2); uitleg(p, 'En Resistance erbij', b + 1.7);
  }),
  'Unarmored Defense': S('Barbarian,Monk', 4.8, [[A + .1, 'zwiep'], [A + 1, 'zwiep']], (p, k) => {
    const b = A + .4, c = b + .8; p.grond(); vechter(p, 88, [b, c], { wie: 'vijand' });
    p.pop({ x: 172, kijk: -1, q: [[0, H.sta], [b - .15, H.sta], [b, H.buk], [b + .25, H.buk], [b + .45, H.sta], [c - .15, H.sta], [c, H.hurk], [c + .25, H.hurk], [c + .5, H.sta]], kop: [[0, 'gewoon'], [c + .4, 'blij']], van: .5 });
    p.zet('inkt', [[246, 74], [254, 70], [262, 76], [270, 70], [278, 74], [274, 90], [276, 110], [248, 110], [250, 90], [246, 74]], .9, .3); p.kruis(262, 90, 20, 1.25);
    uitleg(p, `AC 10 + Dexterity + ${k === 'Monk' ? 'Wisdom' : 'Constitution'}`, c + .6);
  }),
  'Danger Sense': S('Barbarian', 4.6, [[A, 'doel'], [A + .75, 'val']], (p) => {
    const b = A + .75; p.grond(); p.pop({ x: [[0, 120], [A + .35, 120], [b, 206]], q: [[0, H.sta], [A + .3, H.sta], [A + .5, H.spring], [b, H.spring], [b + .2, H.hurk], [b + .8, H.klaar]], op: [[0, 0], [A + .35, 0], [A + .55, 18], [b, 0]], kop: [[0, 'gewoon'], [A, 'o'], [b + .8, 'blij']] });
    p.zeg('!', 122, 38, A, b); const y = p.nu([[0, -30], [A + .3, -30], [b, GROND - 21], [b + .1, GROND - 25], [b + .2, GROND - 21]]);
    p.ring(120, y, 24, 21, A + .29, 'inkt', .01); p.zet('dun', [[108, y - 8], [116, y - 2], [112, y + 7]], A + .29, .01); if (p.t > b) [[-32, -8], [32, -10], [-26, -20], [28, -22]].forEach(([x, z]) => p.zet('dun', [[120 + x, GROND - 4], [120 + x * 1.3, GROND + z]], b, .06, b + .5));
    uitleg(p, 'Advantage op Dexterity saves', b + .8);
  }),
  'Reckless Attack': S('Barbarian', 5.2, [[A + .5, 'zwiep'], [A + .8, 'stro'], [A + 1.9, 'zwiep']], (p) => {
    const b = A + .8, h = houw(b); p.grond(); const w = p.pop({ x: [[0, 50], [A, 50], [b - .3, 104]], q: (t) => (t > A && t < b - .32 ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, h.q)), kop: [[0, 'boos']] }); p.zwaard(w.hand, h.a, 1, .75, 40); boogje(p, w.x, b);
    p.pop({ x: 190, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'o']], van: .5 }); p.raak(182, 74, b, 1.2);
    p.pijl([118, 38], [178, 38], b + .4); p.zeg('Advantage', 150, 24, b + .6); p.pijl([176, 145], [116, 145], b + 1.3, 'blauw'); p.zeg('maar hij ook', 252, 146, b + 1.6);
  }),
  'Fast Movement': S('Barbarian', 4.7, [[A, 'stap'], [A + .6, 'stap'], [A + 1.4, 'kras']], loop('+10 feet')),
  'Unarmored Movement': S('Monk', 4.7, [[A, 'stap'], [A + .6, 'stap'], [A + 1.4, 'kras']], loop('+10 feet, en later meer')),
  'Instinctive Pounce': S('Barbarian', 4.6, [[A, 'brul'], [A + .6, 'zwiep'], [A + 1.05, 'val']], (p) => {
    const b = A + .5, c = b + .55; p.grond(); const w = p.pop({ x: [[0, 62], [b, 62], [c, 178]], q: [[0, H.sta], [A, H.sta], [A + .15, H.brul], [b - .1, H.hurk], [b + .1, H.spring], [c, H.spring], [c + .12, H.hurk], [c + .5, H.brul]], op: [[0, 0], [b, 0], [(b + c) / 2, 34], [c, 0]], kop: [[0, 'gewoon'], [A, 'boos']] });
    if (p.t < b) p.stralen(w.kop[0], w.kop[1], 15, 24, A + .1, { n: 7, soort: 'rood', a: 180, b: 360, weg: b });
    p.zet('rood', [[70, 48], [108, 32], [146, 34], [172, 50]], b, .4); p.pijl([160, 41], [174, 52], b + .4); p.pop({ x: 244, kijk: -1, q: [[0, H.sta], [c, H.sta], [c + .15, H.bang]], kop: [[0, 'gewoon'], [c, 'o']], van: .5 });
    uitleg(p, 'Rage, en meteen ½ Speed', c + .5);
  }),
  'Brutal Strike': S('Barbarian', 4.9, [[A + .5, 'zwiep'], [A + .8, 'stro'], [A + 1.3, 'val']], (p) => {
    const b = A + .8, h = houw(b), o = om(b + .1); p.grond(); const w = p.pop({ x: 96, q: h.q, kop: 'boos' }); p.zwaard(w.hand, h.a, 1, .75, 44); boogje(p, 96, b);
    p.pop({ x: [[0, 182], [b, 182], [b + .5, 236]], q: o.q, rol: o.rol, op: [[0, 0], [b, 0], [b + .25, 20], [b + .5, 0]], kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(174, 74, b, 1.7);
    p.d6(150, 40, 10, 14, b + .5); p.zeg('+1d10', 194, 46, b + .7); uitleg(p, 'En hij vliegt 15 feet weg', b + 1.2);
  }),
  'Relentless Rage': S('Barbarian', 5.4, [[A + .1, 'zwiep'], [A + .4, 'stro'], [A + .85, 'val'], [A + 1.9, 'brul']], (p) => {
    const b = A + .4, c = b + 1.4; p.grond(); vechter(p, 226, [b], { kijk: -1, van: .5, wie: 'vijand' });
    const w = p.pop({ x: 138, q: [[0, H.sta], [b, H.sta], [b + .12, H.au], [b + .5, H.plat], [c, H.plat], [c + .3, H.kniel], [c + .6, H.brul]], rol: [[0, 0], [b + .1, 0], [b + .5, -88], [c, -88], [c + .3, 0]], kop: [[0, 'gewoon'], [b, 'x'], [c + .1, 'boos']] }); p.raak(146, 72, b);
    p.zeg('0 HP', 84, 92, b + .6, c + .1); if (p.t > c + .5) p.stralen(w.kop[0], w.kop[1], 15, 26, c + .5, { n: 9, soort: 'rood', a: 180, b: 360 }); uitleg(p, 'Nog niet klaar!', c + .8);
  }),
  'Retaliation': S('Path of the Berserker', 4.7, [[A, 'zwiep'], [A + .3, 'stro'], [A + .5, 'zwiep'], [A + .8, 'stro']], (p) => {
    const b = A + .3, c = b + .5, h = houw(c); p.grond(); vechter(p, 206, [b], { kijk: -1, van: .5, kop: [[0, 'gewoon'], [c, 'x']] });
    const w = p.pop({ x: 116, q: [[0, H.sta], [b, H.sta], [b + .1, H.au], ...h.q.slice(2)], kop: [[0, 'gewoon'], [b, 'x'], [b + .2, 'boos']] }); p.zwaard(w.hand, h.a, 1, .75); boogje(p, 116, c); p.raak(124, 72, b); p.raak(196, 74, c, 1.3);
    p.zeg('1', 120, 42, b); p.zeg('2', 204, 42, c); uitleg(p, 'Reaction: terugslaan', c + .5);
  }),
  'Intimidating Presence': S('Path of the Berserker', 5.4, [[A + .3, 'brul'], [A + 1, 'stap'], [A + 1.5, 'stap']], verjaag({ tekst: 'Frightened', roep: 'RAAA!' })),

  // Wie vaker slaat
  'Extra Attack': S('Barbarian,Fighter,Monk,Paladin,Ranger,Blood Hunter,College of Valor,College of Swords,Bladesinger,Bladesinging,Armorer,Battle Smith,Pact of the Blade', 4.6, meerKlank(2), meer(2)),
  'Two Extra Attacks': S('Fighter', 5, meerKlank(3), meer(3)),
  'Three Extra Attacks': S('Fighter', 5.6, meerKlank(4), meer(4)),

  // Fighter
  'Second Wind': S('Fighter', 5, [[A, 'adem'], [A + 1, 'glans']], (p) => {
    const b = A + 1; p.grond(60, 260); const w = p.pop({ x: 136, q: (t) => (t < A ? meng(H.moe, H.suf, (Math.sin(t * 6) + 1) / 6) : baan(t, [[A, H.moe], [b, H.juich], [b + .7, H.juich], [b + 1.1, H.klaar]])), kop: [[0, 'dicht'], [A, 'o'], [b, 'blij']] }); p.zwaard([92, GROND - 7], 0, 1, .8);
    for (let i = 0; i < 3; i++) if (p.t > A && p.t < b) { const f = ((p.t - A) * 1.6 + i / 3) % 1; p.zet('blauw', [[w.kop[0] + 46 - f * 26, w.kop[1] - 6 + i * 7], [w.kop[0] + 36 - f * 22, w.kop[1] - 4 + i * 6]], -9); }
    [[172, 74, 8], [196, 56, 10], [222, 78, 7]].forEach(([x, y, r], i) => p.hart(x, y - knip((p.t - b) / 2) * 8, r, b + i * .16)); uitleg(p, '1d10 + level HP terug', b + .8);
  }),
  'Action Surge': S('Fighter', 5.2, [[A, 'zwiep'], [A + .3, 'stro'], [A + 1, 'glans'], [A + 1.2, 'zwiep'], [A + 1.5, 'stro']], (p) => {
    const b = A + .3, c = b + 1.2; p.grond(); const w = vechter(p, 104, [b, c], { kop: [[0, 'gewoon'], [b + .6, 'boos']] }); p.pop({ x: 192, q: klappen(b, c), kijk: -1, kop: [[0, 'gewoon'], [b, 'o'], [c, 'x']], van: .5 }); p.raak(182, 74, b); p.raak(182, 74, c, 1.6);
    p.zeg('Action', 48, 60, b + .15); p.stralen(w.x + 3, 82, 38, 50, b + .6, { n: 16, weg: c + .2 }); p.zeg('+ nog een!', 262, 60, c - .4); uitleg(p, 'In dezelfde beurt', c + .5);
  }),
  'Tactical Shift': S('Fighter', 4.9, [[A, 'glans'], [A + .5, 'stap'], [A + .75, 'zwiep']], (p) => {
    const b = A + .4; p.grond(); p.pop({ x: [[0, 70], [b, 70], [b + .9, 256]], q: ren(b, b + .9), kop: [[0, 'gewoon'], [A, 'blij']] }); p.hart(70, 34, 8, A, 'rood', b + .3); const f = p.nu([[0, 70], [b, 70], [b + .9, 256]]); if (p.t > b && p.t < b + .9) [64, 84].forEach(y => p.streep(f - 28, y, 26));
    const h = houw(b + .62), w = p.pop({ x: 150, q: h.q, kijk: [[0, -1], [b + .4, 1]], kop: [[0, 'gewoon'], [b + .8, 'o']], van: .5, soort: 'inkt' }); p.zwaard(w.hand, h.a, w.kijk, 1); p.zeg('Mis…', 150, 40, b + .75);
    uitleg(p, 'Geen Opportunity Attack', b + 1.3);
  }),
  'Indomitable': S('Fighter', 5.3, worpKlank, worp({ eerst: 4, dan: 17, tekst: 'Rol opnieuw, + je level' })),
  'Studied Attacks': S('Fighter', 5.3, [[A, 'zwiep'], [A + 1, 'doel'], [A + 1.6, 'zwiep'], [A + 1.9, 'stro']], (p) => {
    const b = A + .3, c = b + 1.6; p.grond(); vechter(p, 104, [b, c], { kop: [[0, 'gewoon'], [b + .2, 'o'], [c, 'blij']] });
    p.pop({ x: 192, kijk: -1, q: [[0, H.sta], [b - .18, H.sta], [b, H.buk], [b + .4, H.buk], [b + .8, H.sta], [c, H.sta], [c + .08, H.au], [c + .4, H.sta]], kop: [[0, 'gewoon'], [c, 'x']], van: .5 });
    p.zeg('Mis…', 150, 44, b + .05, c - .3); p.zeg('Aha!', 72, 40, b + .7, c + .2); p.ring(192, 78, 24, 24, b + .8); p.pijl([238, 78], [218, 78], b + 1.1); p.raak(182, 74, c, 1.4); uitleg(p, 'De volgende: Advantage', c + .4);
  }),
  'Improved Critical': S('Champion', 5, [[A, 'rol'], [A + .5, 'doel'], [A + .9, 'zwiep'], [A + 1.2, 'stro']], (p) => {
    const b = A + 1.2, r = p.t > A && p.t < A + .5 ? Math.sin(p.t * 40) * 4 : 0; p.grond(); vechter(p, 76, [b]); p.pop({ x: 160, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(150, 74, b, 2, 'rood', b + 9);
    p.d20(252 + r, 80, 27, p.t < A + .5 ? '?' : 19, .8); if (p.t > A + .5) p.stralen(252, 80, 32, 42, A + .5, { n: 12, soort: 'rood' }); p.zeg('CRIT!', 128, 36, b + .1); uitleg(p, '19 telt ook', b + .7);
  }),
  'Survivor': S('Champion', 5.2, [[A + .2, 'glans'], [A + .9, 'glans'], [A + 1.6, 'glans']], (p) => {
    p.grond(60, 260); p.pop({ x: 120, q: [[0, H.kniel], [A + .2, H.kniel], [A + .5, H.hurk], [A + .9, H.hurk], [A + 1.2, H.moe], [A + 1.6, H.moe], [A + 2, H.juich]], kop: [[0, 'x'], [A + .9, 'gewoon'], [A + 1.6, 'blij']] });
    [0, 1, 2].forEach(i => { p.hart(184 + i * 30, 76, 10, A + .2 + i * .7); p.zeg(String(i + 1), 184 + i * 30, 108, A + .25 + i * .7); }); uitleg(p, 'Elke beurt HP terug', A + 2.1);
  }),

  // Monk
  'Martial Arts': S('Monk', 4.9, [[A + .2, 'stro'], [A + .6, 'stro'], [A + 1.1, 'zwiep'], [A + 1.3, 'stro']], (p) => {
    const a = A + .2, b = a + .4, c = b + .7; p.grond(); p.pop({ x: 116, q: [[0, H.stoot1], [a - .12, H.stoot1], [a, H.stoot2], [a + .2, H.stoot1], [b - .12, H.stoot1], [b, { ...H.stoot2, a: H.stoot2.b, b: H.stoot2.a }], [b + .3, H.stoot1], [c - .15, H.stoot1], [c, H.schop], [c + .3, H.schop], [c + .6, H.stoot1]], kop: [[0, 'boos']] });
    p.pop({ x: [[0, 176], [c, 176], [c + .3, 206]], q: klappen(a, b, c), kijk: -1, kop: [[0, 'gewoon'], [a, 'o'], [c, 'x']], van: .5 }); p.raak(166, 74, a); p.raak(166, 80, b); p.raak(168, 84, c, 1.4);
    p.zeg('1', 140, 40, a); p.zeg('2', 158, 40, b); p.zeg('3', 176, 40, c + .1); uitleg(p, 'De derde: Bonus Action', c + .6);
  }),
  'Deflect Attacks': S('Monk', 5, [[A, 'schot'], [A + .3, 'schram'], [A + 1, 'schot'], [A + 1.25, 'stro']], (p) => {
    const b = A + .3, c = b + .75; p.grond(); const w = p.pop({ x: 86, q: [[0, H.stoot1], [b - .15, H.stoot1], [b, H.wijs], [b + .35, H.gooi1], [c - .08, H.gooi1], [c + .05, H.gooi2], [c + .7, H.klaar]], kop: [[0, 'dicht'], [b, 'gewoon'], [c + .2, 'blij']] });
    p.pop({ x: 246, kijk: -1, q: [[0, H.mik], [c + .2, H.mik], [c + .3, H.au], [c + .8, H.sta]], kop: [[0, 'gewoon'], [b, 'o'], [c + .2, 'x']], van: .5 }); p.schietboog([222, 70], -1, 1);
    if (p.t < b) p.schicht([216, 69], [w.hand[0] + 6, 69], b - .22, .22); else if (p.t < c) p.zet('inkt', [[w.hand[0] - 9, w.hand[1] + 3], [w.hand[0] + 9, w.hand[1] - 3]], -9); else p.schicht([w.hand[0], w.hand[1]], [236, 78], c, .2);
    p.raak(118, 68, b, .8); p.raak(238, 78, c + .2); p.zeg('Pak!', 122, 40, b + .05, c + .5); uitleg(p, 'Minder damage, of terug ermee', c + .6);
  }),
  'Slow Fall': S('Monk', 5, [[A, 'zwiep'], [A + 1.5, 'stap']], (p) => {
    const b = A + 1.5; p.grond(70, 270); p.muur(92, .3, 6); const y = p.nu([[0, 52], [A, 52], [A + .25, 30], [b, 0]]);
    const w = p.pop({ x: (t) => (t < A ? 134 : t < b ? 134 + Math.sin((t - A) * 4) * 9 : 134), op: y, q: [[0, H.val], [b - .1, H.val], [b + .1, H.hurk], [b + .6, H.sta]], kop: [[0, 'o'], [A + .3, 'dicht'], [b + .5, 'blij']] }); if (p.t > A && p.t < b) [-16, 0, 16].forEach(d => p.zet('dun', [[w.x + d, w.kop[1] - 14], [w.x + d + 2, w.kop[1] - 26]], -9));
    p.pijl([208, 44], [208, 116], A + .3, 'rood', 1); p.zeg('zacht…', 246, 84, A + .7); uitleg(p, '−5 × level valschade', b + .4);
  }),
  'Stunning Strike': S('Monk', 4.9, [[A + .3, 'stro'], [A + .7, 'duizel']], (p) => {
    const b = A + .3; p.grond(); p.pop({ x: 116, q: [[0, H.stoot1], [b - .1, H.stoot1], [b, H.stoot2], [b + .3, H.stoot2], [b + .8, H.stoot1]], kop: 'boos' }); const e = p.pop({ x: (t) => 178 + (t > b + .4 ? Math.sin(t * 5) * 3 : 0), q: [[0, H.sta], [b, H.sta], [b + .1, H.au], [b + .5, H.suf]], kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 });
    p.raak(166, 74, b, 1.3, 'blauw'); p.duizel(e.kop, b + .5); uitleg(p, 'Eén klap, en hij is Stunned', b + 1.1);
  }),
  'Evasion': S('Monk,Rogue', 5, [[A, 'zwiep'], [A + .5, 'val']], (p) => {
    const b = A + .5; p.grond(); if (p.t < b) p.bol([-10, 20], [182, 96], A, .5, 8, 'geel'); p.knal(186, 92, 62, b, b + .7);
    p.pop({ x: [[0, 150], [A + .15, 150], [b + .35, 68]], q: [[0, H.klaar], [A + .15, H.klaar], [A + .3, H.bol], [b + .15, H.bol], [b + .35, H.hurk], [b + 1, H.sta]], op: [[0, 0], [A + .15, 0], [b - .05, 40], [b + .35, 0]], rol: [[0, 0], [A + .15, 0], [b + .35, -360]], om: -34, kop: [[0, 'gewoon'], [A + .1, 'o'], [b + .8, 'blij']] });
    const e = p.pop({ x: 214, q: [[0, H.sta], [b, H.sta], [b + .1, H.au], [b + .7, H.suf]], kijk: -1, kop: [[0, 'gewoon'], [A + .2, 'o'], [b, 'x']], van: .5 }); if (p.t > b + .7) [-7, 0, 7].forEach((d, i) => p.zet('dun', Array.from({ length: 5 }, (_, j) => [e.kop[0] + d + Math.sin(j + p.t * 3 + i) * 3, e.kop[1] - 12 - j * 5]), b + .7, .2));
    p.zeg('0 damage', 62, 30, b + .9); p.zeg('oef…', 262, 62, b + .9); uitleg(p, 'Save gehaald? Geen damage!', b + 1.3);
  }),
  'Acrobatic Movement': S('Monk', 5, [[A, 'stap'], [A + .5, 'stap'], [A + 1, 'stap']], (p) => {
    const b = A + .55, muur = 236; p.grond(8, 236); p.muur(muur, .5, 4);
    if (p.t < b) { p.pop({ x: [[0, 60], [A, 60], [b, 214]], q: ren(A, b + 9), kop: 'gewoon' }); } else { const f = p.nu([[b, 0], [b + 1.1, 1]]), v = p.pop({ x: muur - 1, op: 10 + f * 58, rol: -90, q: ritme(H.ren1, H.ren2, 15), kop: 'blij', van: -9 }); [0, 10].forEach(d => p.streep(muur - 20 - d, GROND - 6 - f * 40, 0)); void v; }
    p.pijl([128, 116], [128, 46], b + .5, 'rood', .4); uitleg(p, 'Muur op, en over water', b + 1.3);
  }),
  'Open Hand Technique': S('Warrior of the Open Hand', 4.9, [[A + .3, 'stro'], [A + .4, 'schuif'], [A + .85, 'val']], (p) => {
    const b = A + .3, o = om(b + .1); p.grond(); p.pop({ x: 96, q: [[0, H.stoot1], [b - .1, H.stoot1], [b, H.stoot2], [b + .5, H.stoot2], [b + 1, H.stoot1]], kop: 'gewoon' }); p.pop({ x: [[0, 158], [b, 158], [b + .5, 226]], q: o.q, rol: o.rol, kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(146, 74, b, 1.6);
    p.pijl([150, 141], [222, 141], b + .4); p.zeg('Prone', 236, 92, b + .9); uitleg(p, 'Addle, Push of Topple', b + 1.2);
  }),

  // Rogue
  'Sneak Attack': S('Rogue', 5.3, [[A, 'stap'], [A + .5, 'stap'], [A + 1.2, 'stro']], (p) => {
    const b = A + 1.2, c = [[0, 34], [A, 34], [b - .2, 104]]; p.grond(); const w = p.pop({ x: c, q: (t) => (t < b - .2 ? sluip(A, b - .2)(t) : baan(t, [[b - .2, H.sluip1], [b, H.steek2], [b + .5, H.steek2], [b + 1, H.klaar]])), kop: [[0, 'gewoon'], [b + .3, 'blij']] }); p.zwaard(w.hand, 90, 1, .75, 17);
    p.pop({ wie: 'vijand', x: 172, q: [[0, H.klaar], [b, H.klaar], [b + .1, H.juich], [b + .5, H.suf]], kijk: 1, kop: [[0, 'boos'], [b, 'x']], van: .5 }); p.pop({ wie: 'vriend', x: 258, kijk: -1, q: ritme(H.klaar, H.brul, 6), kop: 'o', van: .8 }); p.zeg('Hé, hier!', 258, 40, 1.35, b); p.zeg('ssst', 52, 48, A, b - .2);
    p.raak(160, 78, b, 1.4); [0, 1, 2].forEach(i => p.d6(188 + i * 23, 36 + (i % 2) * 3, 8.5, i * 17 - 12 + (p.t < b + .7 ? p.t * 400 : 0), b + .3 + i * .1)); uitleg(p, 'Ongezien? Extra d6’s', b + .9);
  }),
  'Cunning Action': S('Rogue', 5, [[A, 'stap'], [A + .4, 'stap'], [A + 1, 'kaart']], (p) => {
    const b = A + .9, weg = p.t > b + .15; p.grond(); if (!weg) p.pop({ x: [[0, 66], [A, 66], [b, 218]], q: ren(A, b, H.hurk), kop: 'gewoon' });
    p.zet('inkt', [[196, GROND], [197, 90], [246, 89], [247, GROND]], .7, .25); p.zet('dun', [[198, 110], [246, 109]], .95, .06); p.zet('dun', [[212, 90], [211, GROND]], 1, .06); p.zet('dun', [[230, 90], [231, GROND]], 1.05, .06);
    if (weg) { const y = 90 - baan(p.t, [[b + .4, 0], [b + .6, 9]]); p.zet('inkt', rond(221, y - 1, 9, 180, 180), -9); if (p.t > b + .6 && Math.sin(p.t * 5) > -.8) { p.zet('inkt', [[218, y - 4], [218.4, y - 1.6]], -9); p.zet('inkt', [[223, y - 4], [223.4, y - 1.6]], -9); } }
    p.pop({ x: 106, kijk: [[0, -1], [b + .3, 1], [b + .9, -1], [b + 1.4, 1]], kop: [[0, 'boos'], [b + .3, 'o']], q: H.sta, van: .5 }); p.zeg('?', 106, 38, b + .4); uitleg(p, 'Dash, Disengage of Hide', b + 1);
  }),
  'Steady Aim': S('Rogue', 5, [[A, 'adem'], [A + 1.2, 'schot'], [A + 1.4, 'stro']], (p) => {
    const b = A + 1.4; p.grond(); const w = p.pop({ x: 72, q: H.mik, kop: [[0, 'gewoon'], [A, 'dicht'], [A + .7, 'gewoon'], [b + .2, 'blij']] }); p.schietboog(w.hand, 1, .75, p.nu([[0, 0], [A, 0], [A + .9, 15], [b - .2, 15], [b - .15, 0]])); if (p.t < b - .2) p.zet('inkt', [[w.hand[0] - 7 - p.nu([[0, 0], [A, 0], [A + .9, 15]]), 70], [w.hand[0] + 9, 70]], .95, .1); else p.schicht([98, 70], [216, 72], b - .2, .2);
    p.pop({ x: 222, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); const r = p.nu([[0, 40], [A + .3, 40], [b - .3, 13]]); p.ring(222, 72, r, r, A + .2); p.raak(214, 72, b, 1.3); [58, 86].forEach(x => p.zet('rood', [[x, GROND + 5], [x + 9, GROND + 8]], A + .4, .08)); p.zeg('stil…', 72, 38, A, b - .1); uitleg(p, 'Advantage, maar Speed 0', b + .5);
  }),
  'Uncanny Dodge': S('Rogue', 4.9, [[A + .1, 'zwiep'], [A + .4, 'schram']], (p) => {
    const b = A + .4; p.grond(); vechter(p, 98, [b], { kop: 'boos', wie: 'vijand' }); p.pop({ x: [[0, 176], [b - .12, 176], [b + .05, 190]], kijk: -1, q: [[0, H.sta], [b - .15, H.sta], [b + .05, H.buk], [b + .5, H.buk], [b + 1, H.sta]], kop: [[0, 'gewoon'], [b - .1, 'o'], [b + .8, 'blij']], van: .5 }); p.raak(170, 70, b, .7);
    p.zeg('12', 236, 60, b + .2); p.zet('rood', [[222, 60], [250, 48]], b + .6, .12); p.pijl([244, 66], [262, 84], b + .75); p.zeg('6', 274, 100, b + 1); uitleg(p, 'Reaction: halve damage', b + 1.2);
  }),
  'Cunning Strike': S('Rogue', 5, [[A + .3, 'stro'], [A + .6, 'rol'], [A + .9, 'val']], (p) => {
    const b = A + .3, o = om(b + .3); p.grond(); const w = p.pop({ x: 88, q: [[0, H.steek1], [b - .15, H.steek1], [b, H.steek2], [b + .4, H.steek2], [b + .9, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] }); p.zwaard(w.hand, 90, 1, .75, 17);
    p.pop({ x: 168, q: o.q, rol: o.rol, kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(156, 78, b, 1.2);
    [0, 1, 2].forEach(i => { const weg = i === 2 ? knip((p.t - b - .5) / .5) : 0; p.d6(56 + i * 24 + weg * 30, 38 + weg * weg * 60 * (weg < 1 ? 1 : 0), 8.5, i * 14 - 10 + weg * 200, 1.1 + i * .1, i === 2 ? b + 1 : Infinity); }); p.kruis(104, 38, 9, b + .5, b + 9); uitleg(p, 'Eén d6 minder, wel Prone', b + 1.2);
  }),
  'Elusive': S('Rogue', 5, [[A + .3, 'schram'], [A + 1, 'schram'], [A + 1.8, 'doel']], (p) => {
    const c = [[0, 180], [A + .2, 180], [A + .5, 236], [A + .9, 236], [A + 1.2, 152], [A + 1.6, 152], [A + 1.9, 206]], x = p.nu(c), y = [[0, 180], [A + .55, 180], [A + .85, 236], [A + 1.25, 236], [A + 1.55, 152], [A + 1.9, 152]]; p.grond(); p.pop({ wie: 'vijand', x: 62, q: H.mik, kop: [[0, 'boos'], [A + 1, 'o']] }); p.schietboog([85, 70], 1, .75, 8); p.pop({ x: c, q: [[0, H.sta], [A + .2, H.sta], [A + .35, H.spring], [A + .5, H.klaar], [A + .9, H.klaar], [A + 1.05, H.spring], [A + 1.2, H.hurk], [A + 1.6, H.hurk], [A + 1.75, H.spring], [A + 1.9, H.juich]], kijk: -1, kop: [[0, 'gewoon'], [A + .5, 'blij']], van: .5 }); void x;
    const r = p.nu(y); p.ring(r, 78, 24, 24, 1.1); p.kruis(r, 78, 15, A + 2); uitleg(p, 'Nooit Advantage tegen jou', A + 2.2);
  }),
  'Reliable Talent': S('Rogue', 5.3, worpKlank, worp({ eerst: 3, dan: 10, tekst: 'Nooit lager dan een 10' })),
  'Stroke of Luck': S('Rogue', 5.3, worpKlank, worp({ eerst: 2, dan: 20, tekst: 'Mislukt? Maak er een 20 van' })),
  'Second-Story Work': S('Thief', 5, [[A, 'stap'], [A + .5, 'stap'], [A + 1.2, 'zwiep']], (p) => {
    const b = A + 1.1, muur = 168; p.grond(); p.zet('inkt', [[muur, GROND], [muur + 1, 100], [muur, 66], [312, 65]], .5, .35); for (let i = 0; i < 3; i++) p.zet('dun', [[muur + 4 + i * 34, 90 + (i % 2) * 16], [muur + 22 + i * 34, 90 + (i % 2) * 16]], .9 + i * .05, .05); p.zet('inkt', [[232, 84], [232, 112], [256, 112], [256, 84], [232, 84]], 1.05, .15);
    p.pop({ x: [[0, 148], [b, 148], [b + .25, 160], [b + .5, 204]], op: [[0, 0], [A, 0], [b, 44], [b + .25, 74], [b + .5, 65]], q: (t) => (t < A ? H.klaar : t < b ? ritme(H.klim1, H.klim2, 11)(t) : baan(t, [[b, H.klim1], [b + .2, H.spring], [b + .5, H.hurk], [b + .9, H.sluip1]])), kop: [[0, 'gewoon'], [b + .6, 'blij']] });
    p.pijl([118, 118], [118, 56], A + .2, 'rood', .6); uitleg(p, 'Climb Speed = Speed', b + .7);
  }),

  // Paladin
  'Lay on Hands': S('Paladin', 5.2, [[A + .4, 'glans'], [A + 1.2, 'glans']], (p) => {
    const b = A + .4, c = b + 1; p.grond(); const w = p.pop({ x: 116, q: [[0, H.sta], [A, H.sta], [b, H.kniel], [c + .3, H.kniel], [c + .9, H.sta]], kop: [[0, 'gewoon'], [b, 'dicht'], [c + .6, 'blij']] });
    p.pop({ x: 226, kijk: -1, q: [[0, H.plat], [c, H.plat], [c + .4, H.kniel], [c + .8, H.juich]], rol: [[0, -88], [c, -88], [c + .4, 0]], op: 0, kop: [[0, 'x'], [c + .2, 'gewoon'], [c + .7, 'blij']], van: .5 }); p.stralen(w.hand[0] + 4, w.hand[1], 6, 20, b + .1, { n: 11, weg: c + .7 });
    [[176, 72, 7], [262, 70, 9], [284, 92, 7]].forEach(([x, y, r], i) => p.hart(x, y, r, b + .5 + i * .2)); uitleg(p, 'HP uit je eigen voorraad', c + .8);
  }),
  'Divine Smite': S('Paladin', 5, [[A, 'glans'], [A + .6, 'zwiep'], [A + .9, 'stro'], [A + .95, 'fanfare']], licht({ straal: true, tekst: '+2d8 Radiant' })),
  'Paladin’s Smite': S('Paladin', 5, [[A, 'glans'], [A + .6, 'zwiep'], [A + .9, 'stro'], [A + .95, 'fanfare']], licht({ straal: true, tekst: '1× zonder spell slot' })),
  'Radiant Strikes': S('Paladin', 4.8, [[A, 'glans'], [A + .6, 'zwiep'], [A + .9, 'stro']], licht({ tekst: 'Elke treffer +1d8 Radiant' })),
  'Faithful Steed': S('Paladin', 5.6, [[A, 'fluit'], [A + .7, 'hoef'], [A + 1.1, 'hoef'], [A + 1.9, 'zwiep']], (p) => {
    const b = A + 1.5, c = b + .4; p.grond(); const s = p.t < b, x = [[0, -60], [A + .4, -60], [b, 134]]; if (p.t > A + .4) { p.dier(x, 'paard', { stap: s ? p.t * 17 : .5, van: -9 }); if (s) [84, 104].forEach(y => p.streep(p.nu(x) - 44, y, 30)); p.stralen(138, 70, 58, 68, c + .4, { n: 14, a: 180, b: 360 }); }
    p.pop({ x: [[0, 218], [b + .1, 218], [c, 138]], op: [[0, 0], [b + .1, 0], [b + .28, 56], [c, 26]], q: [[0, H.sta], [A, H.sta], [A + .1, H.hef], [A + .5, H.hef], [b, H.klaar], [b + .2, H.spring], [c, H.rijd]], kijk: [[0, -1], [b + .15, -1], [c - .05, 1]], kop: [[0, 'gewoon'], [A, 'o'], [A + .4, 'gewoon'], [b, 'blij']] });
    p.noot(188, 48, A + .05, 'blauw', A + .7); p.noot(172, 40, A + .2, 'blauw', A + .7); uitleg(p, 'Find Steed, 1× gratis', c + .6);
  }),
  'Aura of Protection': S('Paladin', 5, [[A, 'glans'], [A + 1.2, 'schot']], (p) => {
    const b = A + 1.3; p.grond(); p.aura(158, 92, A); [[96, .5, 1], [218, .75, -1]].forEach(([x, van, kijk]) => p.pop({ x, kijk, van, q: [[0, H.sta], [A + .5, H.sta], [A + .8, H.klaar]], kop: [[0, 'gewoon'], [A + .6, 'blij']] })); const w = p.pop({ x: 156, q: [[0, H.sta], [A, H.sta], [A + .2, H.hef]], kop: 'gewoon' }); p.zwaard(w.hand, 0, 1, .75, 26);
    p.bol([330, 30], [252, 72], b - .25, .25, 7, 'blauw'); p.raak(250, 74, b, 1.3, 'geel'); p.zeg('+', 96, 44, A + .7); p.zeg('+', 218, 44, A + .8); uitleg(p, '+Charisma op saves', b + .3);
  }),
  'Aura of Courage': S('Paladin', 5.3, [[A, 'glans'], [A + 1, 'stap']], (p) => {
    const b = A + .6, c = b + .8; p.grond(); p.aura(112, 74, A); p.pop({ x: 84, q: H.klaar, kop: 'gewoon' });
    p.pop({ wie: 'vriend', x: (t) => (t < b ? 206 + Math.sin(t * 40) * 1.5 : baan(t, [[b, 206], [c, 142]])), q: (t) => (t < b ? H.bang : t < c ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, [[c, H.klaar], [c + .3, H.wijs]])), kijk: [[0, 1], [b, -1], [c, 1]], kop: [[0, 'o'], [c, 'boos']], van: .5 });
    const z = Math.sin(p.t * 4) * 3, x = 270; p.zet('inkt', [[x - 20, 122], [x - 24, 92], [x - 16, 62 + z], [x, 54 + z], [x + 16, 62 + z], [x + 22, 92], [x + 20, 122], [x + 10, 114], [x, 122], [x - 10, 114], [x - 20, 122]], .8, .35); p.ring(x - 7, 80 + z, 4, 5, 1.2, 'inkt', .08); p.ring(x + 6, 80 + z, 4, 5, 1.25, 'inkt', .08); p.ring(x, 96 + z, 5, 7, 1.3, 'inkt', .08);
    p.zeg('Boe!', 264, 42, A - .2, c); uitleg(p, 'Hierbinnen ben je niet bang', c + .5);
  }),
  'Abjure Foes': S('Paladin', 5.4, [[A + .3, 'glans'], [A + 1, 'stap'], [A + 1.5, 'stap']], verjaag({ tekst: 'Frightened, tot je hem raakt', symbool: true })),

  // Ranger
  'Favored Enemy': S('Ranger', 5.2, [[A + .2, 'doel'], [A + 1.4, 'schot'], [A + 1.6, 'stro']], (p) => {
    const b = A + 1.6, c = [[0, 180], [A + .6, 180], [A + 1.3, 238]]; p.grond(); const w = p.pop({ x: 66, q: H.mik, kop: [[0, 'gewoon'], [b, 'blij']] }); p.schietboog(w.hand, 1, .75, p.nu([[0, 0], [A + 1, 0], [b - .25, 13], [b - .18, 0]])); p.pop({ x: c, q: (t) => (t > A + .6 && t < A + 1.3 ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, klappen(b))), kijk: [[0, -1], [A + .6, 1], [A + 1.3, -1]], kop: [[0, 'gewoon'], [A + .5, 'o'], [b, 'x']], van: .5 });
    const x = p.nu(c); p.ring(x, 78, 23, 23, A + .1); [[-31, 0, -15, 0], [15, 0, 31, 0], [0, -31, 0, -15], [0, 15, 0, 31]].forEach(([q, r, s, v], i) => p.zet('rood', [[x + q, 78 + r], [x + s, 78 + v]], A + .3 + i * .05, .06)); p.schicht([92, 70], [230, 76], b - .2, .2); p.raak(228, 76, b); p.d6(150, 44, 9, 12, b + .3); uitleg(p, 'Hunter’s Mark: +1d6', b + .5);
  }),
  'Roving': S('Ranger', 5, [[A, 'stap'], [A + .6, 'plons'], [A + 1.3, 'plons']], (p) => {
    const b = A + .6, x = p.nu([[0, 36], [A, 36], [b, 118], [b + 1.5, 268]]); p.grond(8, 116); p.zet('inkt', [[116, GROND + 1], [122, 146]], .3, .06); golf(p, 112, .5, 124, 312);
    if (p.t < b) p.pop({ x, q: ren(A, b), kop: 'gewoon' }); else { const s = Math.sin(p.t * 9), y = 108; p.zet('inkt', rond(x + 14, y - 11, 9), -9); p.zet('inkt', [[x + 16, y - 13], [x + 16.4, y - 11]], -9); p.zet('inkt', [[x + 14, y - 7], [x + 18, y - 7.5]], -9); p.zet('inkt', [[x + 6, y - 5], [x - 20, y + 1]], -9); p.zet('inkt', [[x + 3, y - 4], [x + 16, y - 20 - s * 9], [x + 31, y - 6 - s * 8]], -9); p.zet('inkt', [[x - 20, y + 1], [x - 34, y - 3 + s * 4]], -9); [-38, -46].forEach((d, i) => p.zet('blauw', [[x + d, y - 6 - i * 3], [x + d - 4, y - 13 + s * 4]], -9)); }
    p.zeg('+10 feet', 60, 40, A + .3); uitleg(p, 'Klimmen en zwemmen ook', b + 1.4);
  }),
  'Nature’s Veil': S('Ranger', 5, [[A + .2, 'blad'], [A + 1, 'glans']], (p) => {
    const b = A + 1; p.grond(); p.pop({ x: 130, q: [[0, H.sta], [A, H.sta], [A + .3, H.juich], [b, H.juich], [b + .3, H.sluip1]], kop: 'gewoon', soort: p.t < b ? 'inkt' : 'dun' }); p.pop({ x: 238, kijk: [[0, -1], [b + .4, 1], [b + 1, -1]], kop: [[0, 'gewoon'], [b, 'o']], van: .5 });
    for (let i = 0; i < 11; i++) { const h = i * .57 + p.t * 2.6, r = 24 + (i % 3) * 9, y = GROND - 12 - ((i * 23 + p.t * 34) % 92), x = 132 + r * Math.cos(h); p.zet('geel', [[x - 5, y], [x, y - 3.5], [x + 5, y], [x, y + 3], [x - 5, y]], A + i * .05, .1, b + 1.6); } p.zeg('?', 238, 40, b + .3); uitleg(p, 'Weg ben je: Invisible', b + .7);
  }),
  'Tireless': S('Ranger', 4.9, [[A + .3, 'adem'], [A + .8, 'glans']], (p) => {
    const b = A + .8; p.grond(50, 270); p.pop({ x: 130, q: [[0, H.moe], [A + .2, H.moe], [b, H.juich], [b + .8, H.klaar]], kop: [[0, 'dicht'], [A + .3, 'o'], [b, 'blij']] }); if (p.t < A) [0, 1].forEach(i => p.zet('dun', [[150 + i * 11, 52 - i * 9], [156 + i * 11, 52 - i * 9], [150 + i * 11, 59 - i * 9], [156 + i * 11, 59 - i * 9]], .9 + i * .1, .1));
    [[184, 82, 9], [206, 62, 11], [232, 82, 9]].forEach(([x, y, r], i) => p.hart(x, y, r, b + i * .16, 'blauw')); uitleg(p, 'Temporary Hit Points', b + .7);
  }),
  'Feral Senses': S('Ranger', 5.1, [[A, 'doel'], [A + .7, 'doel'], [A + 1.5, 'zwiep']], (p) => {
    const b = A + 1; p.grond(); const w = p.pop({ x: 104, q: [[0, H.sta], [b, H.sta], [b + .2, H.wijs]], kop: [[0, 'dicht']] }); for (let i = 0; i < 4; i++) { const r = ((p.t * 48 + i * 36) % 144); if (p.t > A) p.zet('blauw', Array.from({ length: 13 }, (_, j) => { const h = (-30 + j * 5) * Math.PI / 180; return [w.kop[0] + 8 + r * Math.cos(h), w.kop[1] + r * Math.sin(h)]; }), -9); }
    p.pop({ x: 234, kijk: -1, q: [[0, H.sluip1], [b, H.sluip1], [b + .3, H.juich]], kop: [[0, 'gewoon'], [b, 'o']], van: .5, soort: p.t < b ? 'dun' : 'inkt' }); p.zeg('Jij daar.', 82, 32, b + .1); uitleg(p, 'Blindsight 30 feet', b + .9);
  }),

  // Barbarian, het vervolg
  'Weapon Mastery': S('Barbarian,Fighter,Paladin,Ranger,Rogue', 5.2, [[A, 'zwiep'], [A + .3, 'stro'], [A + 1.2, 'speld']], (p) => {
    const b = A + .3; p.grond(); vechter(p, 76, [b], { kop: [[0, 'gewoon'], [b + .7, 'blij']] }); p.pop({ x: 164, kijk: -1, q: klappen(b), kop: [[0, 'gewoon'], [b, 'o']], van: .5 }); p.raak(154, 74, b);
    ['Push', 'Sap', 'Vex'].forEach((w, i) => p.zeg(w, 262, 62 + i * 24, b + .5 + i * .2)); p.ring(262, 80, 40, 40, b + 1.3); uitleg(p, 'Je wapen kan méér', b + 1.6);
  }),
  'Primal Knowledge': S('Barbarian', 5, lijstKlank, lijst({ rijen: ['Stealth', 'Survival', 'Perception'], tekst: 'In je Rage met Strength' })),
  'Feral Instinct': S('Barbarian', 4.7, eerstKlank, eerst({ tekst: 'Advantage op Initiative' })),
  'Improved Brutal Strike': S('Barbarian', 5.2, [[A + .5, 'zwiep'], [A + .8, 'stro'], [A + 1.2, 'duizel']], (p) => {
    const b = A + .8, h = houw(b); p.grond(); const w = p.pop({ x: 92, q: h.q, kop: 'boos' }); p.zwaard(w.hand, h.a, 1, .75, 44); boogje(p, 92, b); const e = p.pop({ x: [[0, 180], [b, 180], [b + .3, 204]], q: [[0, H.sta], [b, H.sta], [b + .1, H.au], [b + .5, H.suf]], kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(172, 74, b, 1.9); p.duizel(e.kop, b + .5);
    p.zeg('Staggering', 268, 74, b + .7); p.zeg('Sundering', 268, 98, b + 1); uitleg(p, 'Of nog een klap harder', b + 1.4);
  }),
  'Persistent Rage': S('Barbarian', 5, hervulKlank, hervul({ ding: 'vlam', n: 4, vol: 0, erbij: 4, tekst: 'Alle Rages weer terug' })),
  'Indomitable Might': S('Barbarian', 5.3, worpKlank, worp({ eerst: 6, dan: 20, tekst: 'Nooit lager dan je Strength' })),
  'Primal Champion': S('Barbarian', 5.4, stavenKlank, staven('Strength', 'Constitution')),
  'Frenzy': S('Path of the Berserker', 5, [[A, 'brul'], [A + .4, 'zwiep'], [A + .7, 'stro'], [A + 1.1, 'rol']], (p) => {
    const b = A + .7; p.grond(); const w = vechter(p, 92, [b], { kop: 'boos' }); p.stralen(w.kop[0], w.kop[1], 15, 25, A, { n: 8, soort: 'rood', a: 180, b: 360, weg: b + .8 }); p.pop({ x: 184, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(174, 74, b, 1.7);
    [0, 1, 2].forEach(i => p.d6(228 + i * 26, 70 + (i % 2) * 6, 9, p.t < b + .8 ? p.t * 400 + i * 40 : 8 + i * 20, b + .3 + i * .12)); uitleg(p, 'De eerste klap: extra d6’s', b + 1.1);
  }),
  'Mindless Rage': S('Path of the Berserker', 4.9, helderKlank, helder({ boos: true, tekst: 'Niet Charmed, niet Frightened' })),

  // Fighter, het vervolg
  'Fighting Style': S('Fighter,Paladin,Ranger,Blood Hunter,College of Swords', 5, keuzeKlank, keuze({ links: 'boog', rechts: 'schild', onder: ['Archery', 'Defense'], tekst: 'Kies hoe jij vecht' })),
  'Additional Fighting Style': S('Champion', 5, keuzeKlank, keuze({ links: 'schild', rechts: 'zwaard', onder: ['Defense', 'Dueling'], tekst: 'En nog een erbij' })),
  'Tactical Mind': S('Fighter', 5, erbijKlank, erbij({ eerst: 9, plus: '1d10', dan: 16, tekst: 'Second Wind bij je check' })),
  'Tactical Master': S('Fighter', 5.1, [[A, 'kaart'], [A + .8, 'zwiep'], [A + 1.1, 'stro'], [A + 1.2, 'schuif']], (p) => {
    const b = A + 1.1; p.grond(); vechter(p, 84, [b]); p.pop({ x: [[0, 172], [b, 172], [b + .4, 236]], q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'o']], van: .5 }); p.raak(162, 74, b);
    p.zeg('Vex', 50, 40, 1.1); p.zet('rood', [[34, 36], [68, 33]], A + .1, .12); p.zeg('Push!', 116, 40, A + .4); p.pijl([176, 141], [232, 141], b + .4); uitleg(p, 'Ook Push, Sap of Slow', b + .8);
  }),
  'Remarkable Athlete': S('Champion', 4.7, eerstKlank, eerst({ tekst: 'Advantage: Initiative' })),
  'Heroic Warrior': S('Champion', 4.8, [[A + .3, 'glans'], [A + 1, 'glans']], (p) => {
    p.grond(); const y = p.nu([[0, -24], [A, -24], [A + .6, 34]]); const w = p.pop({ x: 140, q: [[0, H.klaar], [A, H.klaar], [A + .5, H.hef]], kop: [[0, 'gewoon'], [A + .5, 'blij']] }); p.zwaard(w.hand2, 160, 1, .75, 24); if (p.t > A) DING.ster(p, 156, y, -9); p.stralen(156, 34, 15, 25, A + .6, { n: 10 }); p.pop({ x: 236, kijk: -1, kop: [[0, 'gewoon'], [A + .5, 'o']], q: H.klaar, van: .5 });
    uitleg(p, 'Elke beurt Heroic Inspiration', A + 1);
  }),
  'Superior Critical': S('Champion', 5, [[A, 'rol'], [A + .5, 'doel'], [A + .9, 'zwiep'], [A + 1.2, 'stro']], (p) => {
    const b = A + 1.2, r = p.t > A && p.t < A + .5 ? Math.sin(p.t * 40) * 4 : 0; p.grond(); vechter(p, 76, [b], { kop: 'boos' }); p.pop({ x: 160, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(150, 74, b, 2.4, 'rood', b + 9); p.d20(252 + r, 80, 27, p.t < A + .5 ? '?' : 18, .8); if (p.t > A + .5) p.stralen(252, 80, 32, 44, A + .5, { n: 14, soort: 'rood' }); p.zeg('CRIT!', 128, 36, b + .1); uitleg(p, 'Nu al bij 18', b + .7);
  }),

  // Monk, het vervolg
  'Monk’s Focus': S('Monk', 5.2, [[A, 'adem'], [A + .5, 'glans'], [A + 1, 'glans']], (p) => {
    p.grond(); const w = p.pop({ x: 86, q: H.zit, kop: [[0, 'dicht']], op: (t) => (t > A ? 4 + Math.sin(t * 2.5) * 3 : 0) }); for (let i = 0; i < 4; i++) { const h = i * 1.57 + p.t * 1.6; DING.punt(p, w.kop[0] - 3 + 34 * Math.cos(h), 92 + 15 * Math.sin(h), A + i * .15); }
    ['Flurry of Blows', 'Patient Defense', 'Step of the Wind'].forEach((x, i) => p.zeg(x, 228, 58 + i * 26, A + .6 + i * .35)); uitleg(p, 'Drie trucs voor je Focus', A + 1.8);
  }),
  'Uncanny Metabolism': S('Monk', 5, hervulKlank, hervul({ ding: 'punt', n: 5, vol: 1, erbij: 4, tekst: 'Alle Focus terug, en HP', ook: true })),
  'Empowered Strikes': S('Monk', 4.7, [[A, 'glans'], [A + .5, 'stro']], (p) => {
    const b = A + .5; p.grond(); const w = p.pop({ x: 112, q: [[0, H.stoot1], [b - .1, H.stoot1], [b, H.stoot2], [b + .5, H.stoot2], [b + .9, H.stoot1]], kop: 'boos' }); p.stralen(w.hand[0] + 2, w.hand[1], 6, 13, A, { n: 9, soort: 'blauw' }); p.pop({ x: [[0, 174], [b, 174], [b + .3, 204]], q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 });
    for (let i = 0; i < 3; i++) p.zet('blauw', Array.from({ length: 7 }, (_, j) => { const h = (-40 + j * 13) * Math.PI / 180, r = 14 + i * 12 + knip((p.t - b) * 2) * 16; return [150 + r * Math.cos(h), 74 + r * Math.sin(h)]; }), b + i * .05, .06, b + .8); uitleg(p, 'Force damage, als je wilt', b + .8);
  }),
  'Heightened Focus': S('Monk', 5.2, [[A + .1, 'stro'], [A + .4, 'stro'], [A + .7, 'stro']], (p) => {
    const l = [A + .1, A + .4, A + .7], n = { ...H.stoot2, a: H.stoot2.b, b: H.stoot2.a }; p.grond(); p.pop({ x: 108, q: [[0, H.stoot1], [l[0] - .1, H.stoot1], [l[0], H.stoot2], [l[1] - .12, H.stoot1], [l[1], n], [l[2] - .12, H.stoot1], [l[2], H.stoot2], [l[2] + .3, H.stoot2], [l[2] + .6, H.stoot1]], kop: 'boos' }); p.pop({ x: 168, q: klappen(...l), kijk: -1, kop: [[0, 'gewoon'], [l[0], 'o'], [l[2], 'x']], van: .5 }); l.forEach((b, i) => { p.raak(158, 70 + i * 8, b, 1.1); p.zeg(String(i + 1), 146 + i * 18, 42, b); });
    DING.punt(p, 250, 82, 1); p.zeg('1 punt', 250, 112, l[2] + .3); uitleg(p, 'Drie klappen voor één Focus', l[2] + .8);
  }),
  'Self-Restoration': S('Monk', 4.9, helderKlank, helder({ tekst: 'Elke beurt een conditie weg' })),
  'Deflect Energy': S('Monk', 5, [[A, 'vuur'], [A + .3, 'schram'], [A + 1, 'vuur'], [A + 1.25, 'stro']], (p) => {
    const b = A + .3, c = b + .75; p.grond(); const w = p.pop({ x: 86, q: [[0, H.stoot1], [b - .15, H.stoot1], [b, H.wijs], [b + .35, H.gooi1], [c - .08, H.gooi1], [c + .05, H.gooi2], [c + .7, H.klaar]], kop: [[0, 'dicht'], [b, 'gewoon'], [c + .2, 'blij']] }); const e = p.pop({ x: 246, kijk: -1, q: [[0, H.klaar], [A - .1, H.klaar], [A, H.wijs], [c + .2, H.wijs], [c + .3, H.au], [c + .8, H.sta]], kop: [[0, 'gewoon'], [b, 'o'], [c + .2, 'x']], van: .5 });
    p.bol(e.hand, [w.hand[0] + 4, 68], b - .25, .25, 8, 'geel'); if (p.t >= b && p.t < c) p.zet('geel', Array.from({ length: 13 }, (_, i) => { const h = i * .9 + p.t * 20, q = 7 * (.4 + .6 * i / 12); return [w.hand[0] + 4 + q * Math.cos(h), w.hand[1] + q * Math.sin(h)]; }), -9); p.bol(w.hand, [236, 78], c, .2, 8, 'geel'); p.raak(236, 78, c + .2, 1.4, 'geel'); uitleg(p, 'Nu tegen elk soort damage', c + .6);
  }),
  'Disciplined Survivor': S('Monk', 5.3, worpKlank, worp({ eerst: 5, dan: 15, tekst: '1 Focus: save opnieuw' })),
  'Perfect Focus': S('Monk', 5, hervulKlank, hervul({ ding: 'punt', n: 4, vol: 1, erbij: 3, tekst: 'Je vult aan tot 4 Focus' })),
  'Superior Defense': S('Monk', 4.9, weerstandKlank, weerstand({ tekst: 'Resistance, behalve Force', roep: '3 Focus' })),
  'Body and Mind': S('Monk', 5.4, stavenKlank, staven('Dexterity', 'Wisdom')),
  'Wholeness of Body': S('Warrior of the Open Hand', 4.9, [[A, 'adem'], [A + .7, 'glans']], (p) => {
    p.grond(60, 260); const w = p.pop({ x: 130, q: H.zit, kop: [[0, 'x'], [A, 'dicht'], [A + 1, 'blij']] }); p.ring(134, 104, 42, 36, A + .2, 'blauw'); [[186, 88, 9], [206, 64, 11], [230, 90, 8]].forEach(([x, y, r], i) => p.hart(x, y, r, A + .6 + i * .2)); p.d6(76, 74, 10, p.t < A + .6 && p.t > A ? p.t * 400 : 12, .9); void w; uitleg(p, 'HP terug met een Bonus Action', A + 1.3);
  }),
  'Fleet Step': S('Warrior of the Open Hand', 4.9, [[A, 'stro'], [A + .5, 'stap'], [A + .8, 'stap']], (p) => {
    const b = A + .1, c = b + .5, x = [[0, 60], [c, 60], [c + .7, 250]]; p.grond(); p.pop({ x, q: (t) => (t < c ? baan(t, [[0, H.stoot1], [b - .1, H.stoot1], [b, H.stoot2], [c - .1, H.stoot1]]) : ren(c, c + .7)(t)), kijk: 1, kop: [[0, 'gewoon'], [c + .7, 'blij']] }); p.pop({ x: 118, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(108, 74, b); if (p.t > c && p.t < c + .7) [60, 80, 100].forEach(y => p.streep(p.nu(x) - 24, y, 34));
    p.zeg('klap', 96, 40, b); p.zeg('en weg!', 214, 40, c + .4); uitleg(p, 'Step of the Wind erachteraan', c + 1);
  }),
  'Quivering Palm': S('Warrior of the Open Hand', 5.6, [[A, 'stro'], [A + .5, 'duizel'], [A + 1.9, 'val']], (p) => {
    const b = A + .1, c = b + 1.8, o = om(c); p.grond(); const w = p.pop({ x: [[0, 96], [b + .4, 96], [b + 1, 60]], q: [[0, H.stoot1], [b - .1, H.stoot1], [b, H.stoot2], [b + .4, H.stoot2], [b + .7, H.sta], [c - .2, H.sta], [c, H.hef]], kijk: [[0, 1], [b + .5, -1], [c - .3, 1]], kop: [[0, 'gewoon'], [b + .5, 'dicht']] }); void w; const e = p.pop({ x: (t) => 158 + (t > b && t < c ? Math.sin(t * 60) * 1.4 : t > c ? knip((t - c) * 2) * 24 : 0), q: [[0, H.sta], [b, H.sta], [b + .1, H.au], [b + .4, H.sta], ...o.q.slice(1)], rol: o.rol, kijk: -1, kop: [[0, 'gewoon'], [b, 'o'], [c, 'x']], van: .5 });
    if (p.t > b && p.t < c) [16, 22].forEach(r => p.zet('blauw', Array.from({ length: 14 }, (_, i) => { const h = i / 13 * 6.28, q = r + Math.sin(i * 3 + p.t * 30) * 2; return [e.borst[0] + q * Math.cos(h), e.borst[1] + 14 + q * Math.sin(h)]; }), -9)); p.zeg('dagen later…', 236, 60, b + .7, c); p.zeg('knip', 62, 34, c); p.raak(158, 80, c, 2, 'blauw'); uitleg(p, '10d12 Force', c + .5);
  }),

  // Paladin, het vervolg
  'Channel Divinity#Paladin': S('Paladin', 5.1, [[A, 'doel'], [A + .7, 'doel'], [A + 1.2, 'grom']], (p) => {
    const b = A + 1; p.grond(); const w = p.pop({ x: 92, q: [[0, H.sta], [A, H.sta], [A + .2, H.hef]], kop: [[0, 'gewoon'], [A, 'dicht'], [b, 'gewoon']] }); for (let i = 0; i < 4; i++) { const r = ((p.t * 48 + i * 36) % 144); if (p.t > A && p.t < b + .8) p.zet('geel', Array.from({ length: 11 }, (_, j) => { const h = (-26 + j * 5.4) * Math.PI / 180; return [w.kop[0] + 8 + r * Math.cos(h), w.kop[1] + 4 + r * Math.sin(h)]; }), -9); }
    p.pop({ x: 168, kop: 'gewoon', kijk: -1, van: .5 }); const e = p.pop({ x: 240, kijk: -1, q: [[0, H.sta], [b, H.sta], [b + .2, H.brul]], kop: [[0, 'gewoon'], [b, 'boos']], van: .7 }); if (p.t > b) for (const k of [-1, 1]) p.zet('rood', [[e.kop[0] + k * 5, e.kop[1] - 8], [e.kop[0] + k * 9, e.kop[1] - 15], [e.kop[0] + k * 7, e.kop[1] - 21]], b, .1); p.zeg('Fiend!', 252, 34, b + .2); uitleg(p, 'Divine Sense, 60 feet', b + .8);
  }),
  'Restoring Touch': S('Paladin', 4.9, helderKlank, helder({ vriend: true, tekst: '5 HP per conditie' })),
  'Aura Expansion': S('Paladin', 5, [[A, 'glans'], [A + .8, 'glans']], (p) => {
    const r = p.nu([[0, 46], [A + .3, 46], [A + 1.2, 146]]); p.grond(); p.aura(160, r, .9); p.pop({ x: 160, q: [[0, H.sta], [A, H.sta], [A + .3, H.juich]], kop: 'gewoon' }); [[56, 1], [104, 1], [216, -1], [266, -1]].forEach(([x, k], i) => p.pop({ x, kijk: k, van: .4 + i * .15, duur: .35, kop: [[0, 'gewoon'], [A + .7 + (i % 3 ? 0 : .4), 'blij']] })); p.pijl([176, 146], [292, 146], A + 1, 'rood', .3); p.pijl([144, 146], [28, 146], A + 1, 'rood', .3); uitleg(p, 'Van 10 naar 30 feet', A + 1.5);
  }),
  'Sacred Weapon': S('Oath of Devotion', 4.9, [[A + .1, 'glans'], [A + .9, 'zwiep'], [A + 1.2, 'stro']], (p) => {
    const b = A + 1.2; p.grond(); const h = houw(b), w = p.pop({ x: 98, q: [[0, H.klaar], [A, H.klaar], [A + .2, H.hef], [A + .7, H.hef], ...h.q.slice(1)], kop: 'gewoon' }), hoek = [[0, 14], [A, 14], [A + .2, 0], [A + .7, 0], ...h.a.slice(1)], punt = p.zwaard(w.hand, hoek, 1, .75); for (let i = 1; i < 4; i++) { const q = meng(w.hand, punt, i / 3); p.stralen(q[0], q[1], 4, 11, A + .1 + i * .05, { n: 6 }); } p.pop({ x: 192, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(182, 74, b, 1.4, 'geel');
    p.zeg('+Charisma', 250, 60, b + .2); uitleg(p, 'Je wapen geeft licht', b + .6);
  }),
  'Oath Spells': S('Oath of Devotion', 4.9, boekKlank, boek({ ding: 'zon', tekst: 'Altijd prepared' })),
  'Aura of Devotion': S('Oath of Devotion', 5, helderKlank, (p) => { p.aura(140, 104, .8); helder({ vriend: true, tekst: 'In je aura is niemand Charmed' })(p); }),
  'Smite of Protection': S('Oath of Devotion', 5, [[A, 'zwiep'], [A + .3, 'stro'], [A + .6, 'glans']], (p) => {
    const b = A + .3; p.grond(); vechter(p, 132, [b]); p.aura(104, 78, .8); p.pop({ x: 66, q: H.klaar, kop: [[0, 'gewoon'], [b + .5, 'blij']], van: .5 }); p.pop({ x: 222, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .6 }); p.stralen(214, 80, 8, 24, b, { n: 10, weg: b + .8 }); DING.schild(p, 100, 76, b + .4, 'geel'); DING.schild(p, 178, 82, b + .5, 'geel'); p.schicht([330, 50], [192, 76], b + 1.1, .2, 'ketst'); uitleg(p, 'Smite geeft Half Cover', b + 1.3);
  }),
  'Holy Nimbus': S('Oath of Devotion', 5, [[A, 'fanfare'], [A + 1, 'vuur']], (p) => {
    p.grond(); p.aura(136, 96, .8); const w = p.pop({ x: 136, q: [[0, H.sta], [A, H.sta], [A + .3, H.juich]], kop: [[0, 'gewoon'], [A + .3, 'dicht']] }); p.stralen(w.borst[0], 78, 30, 58, A + .2, { n: 18 }); p.pop({ x: 226, q: [[0, H.klaar], [A + .8, H.klaar], [A + 1, H.bang]], kijk: -1, kop: [[0, 'boos'], [A + .8, 'x']], van: .5 }); p.vlam(220, 58, 17, A + 1); p.vlam(233, 92, 14, A + 1.1); uitleg(p, 'Radiant, elke beurt', A + 1.3); p.zeg('Zonlicht!', 262, 40, A + .5);
  }),

  // Ranger, het vervolg
  'Deft Explorer': S('Ranger', 5, lijstKlank, lijst({ rijen: ['Survival', 'Elvish', 'Goblin'], tekst: 'Expertise en twee talen' })),
  'Relentless Hunter': S('Ranger', 5, [[A, 'zwiep'], [A + .3, 'stro'], [A + 1, 'doel']], (p) => {
    const b = A + .3; p.grond(); const w = p.pop({ x: 104, q: klappen(b), kop: [[0, 'gewoon'], [b, 'x'], [b + .5, 'boos']] }); vechter(p, 34, [b], { van: .5, wie: 'vijand' }); p.raak(92, 74, b); p.pop({ x: 246, kijk: -1, kop: [[0, 'gewoon'], [b + .8, 'o']], van: .6 }); p.ring(246, 78, 25, 25, 1.1); p.zet('blauw', [[w.kop[0] + 12, w.kop[1]], [180, 60 + Math.sin(p.t * 5) * 4], [220, 74]], 1.2, .2); if (p.t > b + .5) p.stralen(246, 78, 30, 38, b + .5, { n: 10, soort: 'rood' }); uitleg(p, 'Je mark blijft staan', b + .9);
  }),
  'Precise Hunter': S('Ranger', 5, [[A, 'doel'], [A + 1.2, 'schot'], [A + 1.4, 'stro']], (p) => {
    const b = A + 1.4; p.grond(); const w = p.pop({ x: 66, q: H.mik, kop: [[0, 'gewoon'], [b, 'blij']] }); p.schietboog(w.hand, 1, .75, p.nu([[0, 0], [A, 0], [b - .3, 14], [b - .18, 0]])); p.pop({ x: 236, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); [26, 17, 8].forEach((r, i) => p.ring(236, 76, r, r, i ? A + i * .3 : 1.1)); p.schicht([92, 70], [232, 76], b - .2, .2); p.raak(232, 76, b, 1.7); uitleg(p, 'Advantage op je prooi', b + .5);
  }),
  'Foe Slayer': S('Ranger', 5, [[A, 'schram'], [A + .6, 'rol'], [A + 1.1, 'doel']], (p) => {
    p.grond(); p.pop({ x: 66, q: [[0, H.klaar], [A + 1, H.klaar], [A + 1.4, H.juich]], kop: [[0, 'gewoon'], [A + 1, 'blij']] }); p.zet('dun', [[118, 58], [142, 58], [142, 82], [118, 82], [118, 58]], .8, .15); p.zeg('d6', 130, 77, 1); p.kruis(130, 70, 15, A + .1); p.pijl([156, 70], [186, 70], A + .4); const x = 224 + (p.t < A + 1.1 ? Math.sin(p.t * 40) * 3 : 0); p.zet('inkt', [[x, 42], [x + 27, 66], [x + 24, 80], [x, 98], [x - 24, 80], [x - 27, 66], [x, 42]], A + .6, .25); p.zet('dun', [[x, 42], [x + 13, 78], [x, 86], [x - 13, 78], [x, 42]], A + .8, .15); p.zeg('d10', x, 76, A + 1.1); p.stralen(224, 70, 32, 42, A + 1.2, { n: 12, soort: 'rood' }); uitleg(p, 'Je Hunter’s Mark bijt harder', A + 1.5);
  }),
  'Hunter’s Lore': S('Hunter', 5, [[A, 'doel'], [A + .5, 'kras'], [A + .9, 'kras']], (p) => {
    p.grond(); p.pop({ x: 60, q: [[0, H.sta], [A, H.sta], [A + .2, { ...H.sta, a: [12, -72] }]], kop: [[0, 'gewoon'], [A + 1.4, 'blij']] }); p.pop({ x: 156, kijk: -1, kop: [[0, 'boos'], [A + .8, 'o']], van: .5 }); p.ring(156, 78, 25, 25, 1.1); p.pijl([176, 60], [200, 54], A + .3); p.zeg('vuur: au!', 254, 58, A + .5); p.pijl([176, 88], [200, 92], A + .8); p.zeg('gif: niets', 254, 98, A + 1); uitleg(p, 'Je kent zijn zwakke plek', A + 1.5);
  }),
  'Hunter’s Prey': S('Hunter', 5, keuzeKlank, keuze({ links: 'zwaard', rechts: 'boog', onder: ['Colossus', 'Horde'], tekst: 'Eén grote, of een hele groep' })),
  'Defensive Tactics': S('Hunter', 4.9, [[A, 'stap'], [A + .4, 'zwiep'], [A + .8, 'zwiep']], (p) => {
    const b = A + .9, x = [[0, 40], [A, 40], [b, 276]], een = A + .42, twee = A + .72; p.grond(); p.pop({ x, q: ren(A, b), kop: [[0, 'gewoon'], [b, 'blij']] }); for (const [ex, t] of [[110, een], [196, twee]]) { const h = houw(t), e = p.pop({ x: ex, q: h.q, kijk: 1, kop: [[0, 'boos'], [t + .2, 'o']], van: .5 }); p.zwaard(e.hand, h.a, 1, 1, 28); p.zeg('Mis', ex, 40, t); } uitleg(p, 'Dwars door de horde', b + .5);
  }),
  'Superior Hunter’s Prey': S('Hunter', 5, [[A, 'schot'], [A + .2, 'stro'], [A + .7, 'stro']], (p) => {
    const b = A + .2; p.grond(); const w = p.pop({ x: 54, q: H.mik, kop: [[0, 'gewoon'], [b + .6, 'blij']] }); p.schietboog(w.hand, 1, .75); p.pop({ x: 168, q: klappen(b), kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.pop({ x: 256, q: klappen(b + .5), kijk: -1, kop: [[0, 'gewoon'], [b + .5, 'x']], van: .65 }); p.ring(168, 78, 24, 24, 1.1); p.schicht([80, 70], [160, 76], b - .16, .16); p.raak(160, 76, b); p.zet('rood', [[178, 60], [212, 40], [244, 62]], b + .2, .25); p.raak(248, 76, b + .5, 1.3); p.d6(212, 60, 8.5, p.t * 90, b + .3); uitleg(p, 'De mark springt over', b + 1);
  }),
  'Superior Hunter’s Defense': S('Hunter', 4.9, weerstandKlank, weerstand({ tekst: 'Reaction: Resistance' })),

  // Rogue, het vervolg
  'Expertise': S('Bard,Rogue,Ranger', 5, lijstKlank, (p, k) => lijst({ rijen: k === 'Bard' ? ['Performance', 'Persuasion'] : k === 'Ranger' ? ['Survival', 'Nature'] : ['Stealth', 'Sleight of Hand'], dubbel: true, tekst: 'Proficiency telt dubbel' })(p)),
  'Thieves’ Cant': S('Rogue', 5, [[A, 'kaart'], [A + 1, 'kaart']], (p) => {
    p.grond(); p.pop({ x: 92, q: [[0, H.sta], [A, H.sta], [A + .2, { ...H.sta, a: [12, -64] }]], kop: [[0, 'gewoon'], [A, 'o'], [A + .5, 'gewoon']] }); p.pop({ x: 226, kijk: -1, q: [[0, H.sta], [A + 1, H.sta], [A + 1.2, { ...H.sta, a: [12, -64] }]], kop: [[0, 'gewoon'], [A + 1, 'blij']], van: .5 }); p.pop({ x: 160, q: H.sta, kop: 'gewoon', van: .7, soort: 'dun' });
    p.zeg('Mooi weer hè?', 92, 38, 1.1, A + .5); if (p.t > A + .4) { DING.zwaard(p, 104, 32, A + .5); DING.punt(p, 128, 32, A + .6); p.pijl([146, 32], [186, 32], A + .8); } p.zeg('!', 228, 40, A + 1.1); uitleg(p, 'Eén zin, twee boodschappen', A + 1.5);
  }),
  'Improved Cunning Strike': S('Rogue', 5, [[A + .3, 'stro'], [A + .7, 'rol'], [A + 1, 'val']], (p) => {
    const b = A + .3, o = om(b + .3); p.grond(); const w = p.pop({ x: 88, q: [[0, H.steek1], [b - .15, H.steek1], [b, H.steek2], [b + .4, H.steek2], [b + .9, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] }); p.zwaard(w.hand, 90, 1, .75, 17); const e = p.pop({ x: 168, q: o.q, rol: o.rol, kijk: -1, kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); void e; p.raak(156, 78, b, 1.2); p.zeg('Prone', 196, 98, b + .9); p.zeg('Poisoned', 264, 74, b + 1.1); for (let i = 0; i < 3; i++) p.zet('geel', rond(214 + i * 12 + Math.sin(p.t * 3 + i) * 3, 112 - ((p.t * 14 + i * 9) % 26), 2.6), b + .8, .08); uitleg(p, 'Twee trucs in één steek', b + 1.4);
  }),
  'Devious Strikes': S('Rogue', 5.1, [[A + .3, 'stro'], [A + .7, 'val'], [A + 1.2, 'adem']], (p) => {
    const b = A + .3, o = om(b + .2); p.grond(); p.pop({ x: 96, q: [[0, H.sluip1], [b - .15, H.zwaai1], [b, H.zwaai2], [b + .4, H.zwaai2], [b + .8, H.klaar]], kop: [[0, 'gewoon'], [b + .5, 'blij']] }); p.pop({ wie: 'vijand', x: 168, q: o.q, rol: o.rol, kijk: 1, kop: [[0, 'gewoon'], [b, 'x'], [b + .7, 'dicht']], van: .5 }); p.raak(158, 62, b, 1.3); if (p.t > b + .8) [0, 1, 2].forEach(i => { const f = (p.t * .4 + i / 3) % 1, x = 196 + f * 14, y = 108 - f * 40, r = 3 + f * 4; p.zet('blauw', [[x, y], [x + r, y], [x, y + r], [x + r, y + r]], -9); }); p.zeg('Daze', 274, 44, b + .7); p.zeg('Knock Out', 274, 66, b + .95); p.zeg('Obscure', 274, 88, b + 1.2); uitleg(p, 'Nog gemenere trucs', b + 1.6);
  }),
  'Slippery Mind': S('Rogue', 4.9, helderKlank, helder({ tekst: 'Proficient: Wisdom en Charisma saves' })),
  'Fast Hands': S('Thief', 4.9, [[A, 'kaart'], [A + .5, 'speld'], [A + 1, 'glans']], (p) => {
    p.grond(); p.pop({ x: 104, q: (t) => (t > A && t < A + 1 ? ritme(H.hurk, { ...H.hurk, a: [25, -29], b: [18, -24] }, 34)(t) : baan(t, [[0, H.hurk], [A + 1.1, H.hurk], [A + 1.4, H.juich]])), kop: [[0, 'gewoon'], [A + 1.1, 'blij']] }); const o = p.nu([[0, 0], [A + 1, 0], [A + 1.2, 1]]); p.zet('wapen', [[142, GROND], [142, 98], [214, 98], [214, GROND], [142, GROND]], .6, .25); p.zet('wapen', [[142, 98], [146 - o * 14, 84 - o * 18], [206 - o * 6, 84 - o * 26], [214, 98]], .85, .15); p.zet('wapen', rond(178, 108, 4), 1, .06); if (p.t > A && p.t < A + 1) [0, 1, 2].forEach(i => p.zet('dun', [[132 + i * 4, 90 + i * 6], [140 + i * 4, 84 + i * 6]], -9)); p.stralen(178, 92, 8, 24, A + 1.1, { n: 9, a: 200, b: 340 }); uitleg(p, 'Slot open, als Bonus Action', A + 1.5);
  }),
  'Supreme Sneak': S('Thief', 5, [[A + .3, 'schot'], [A + .5, 'stro'], [A + .8, 'kaart']], (p) => {
    const b = A + .5; p.grond(); const y = p.nu([[0, 0], [A, 0], [A + .2, 30], [b + .1, 30], [b + .3, 0]]); p.zet('inkt', [[56, GROND], [57, 90], [104, 89], [105, GROND]], .5, .25); p.zet('dun', [[58, 110], [104, 109]], .75, .06); if (y > 1) { const Y = 92 - y; p.zet('dun', rond(80, Y, 9), -9); p.zet('dun', [[80, Y + 9], [80, 90]], -9); p.zet('dun', [[80, Y + 14], [100, Y + 8]], -9); } p.schicht([108, 74], [222, 76], b - .2, .2); p.pop({ x: 230, kijk: [[0, -1], [b + .5, 1], [b + 1, -1]], q: klappen(b), kop: [[0, 'gewoon'], [b, 'x'], [b + .4, 'o']], van: .6 }); p.raak(222, 76, b, 1.2); p.zeg('Wie?', 230, 38, b + .4); p.zeg('ssst', 80, 74, b + .6); uitleg(p, 'Je blijft verborgen', b + 1);
  }),
  'Use Magic Device': S('Thief', 5.3, bandenKlank, banden(4, 'Attunement met vier items')),
  'Thief’s Reflexes': S('Thief', 5, eerstKlank, eerst({ tekst: 'Twee beurten in ronde één', tweemaal: true })),

  // Blood Hunter
  'Hunter’s Bane': S('Blood Hunter', 5, [[A, 'adem'], [A + .6, 'grom']], (p) => { p.grond(); p.pop({ x: 84, q: [[0, H.sta], [A, H.sta], [A + .3, H.hurk]], kop: [[0, 'gewoon'], [A + .3, 'boos']] }); [130, 160, 190].forEach((x, i) => DING.poot(p, x, GROND - 8 - (i % 2) * 5, .8 + i * .1)); const e = p.pop({ x: 252, kijk: -1, q: H.sluip1, soort: p.t < A + 1 ? 'dun' : 'inkt', kop: [[0, 'boos'], [A + 1, 'o']], van: .5 }); for (const k of [-1, 1]) p.zet('rood', [[e.kop[0] + k * 5, e.kop[1] - 8], [e.kop[0] + k * 9, e.kop[1] - 17]], A + 1, .1); p.pijl([122, 96], [214, 92], A + .5, 'rood', .4); uitleg(p, 'Je ruikt het kwaad', A + 1.3); }),
  'Blood Maledict': S('Blood Hunter', 5, [[A, 'schram'], [A + .5, 'vuur'], [A + 1, 'duizel']], (p) => { const b = A + .8; p.grond(); const w = p.pop({ x: 84, q: [[0, H.klaar], [A, H.klaar], [A + .2, H.wijs]], kop: 'boos' }); for (let i = 0; i < 3; i++) p.zet('rood', [[w.hand2[0] + i * 3, w.hand2[1] + 8 + ((p.t * 30 + i * 12) % 30)], [w.hand2[0] + i * 3, w.hand2[1] + 13 + ((p.t * 30 + i * 12) % 30)]], A, .05); p.zet('rood', Array.from({ length: 14 }, (_, i) => [meng(118, 208, i / 13), 68 + Math.sin(i * 1.1 + p.t * 7) * 7]), A + .2, .5, b + .6); const e = p.pop({ x: 220, kijk: -1, q: [[0, H.sta], [b, H.sta], [b + .1, H.au], [b + .5, H.suf]], kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.duizel(e.kop, b + .4); uitleg(p, 'Je legt een Blood Curse op', b + .9); }),
  'Crimson Rite': S('Blood Hunter', 5, [[A, 'schram'], [A + .3, 'vuur'], [A + 1.3, 'zwiep'], [A + 1.6, 'stro']], (p) => { const b = A + 1.6, h = houw(b); p.grond(); const w = p.pop({ x: 98, q: [[0, H.klaar], [A, H.klaar], [A + .2, H.hef], [A + .9, H.hef], ...h.q.slice(1)], kop: [[0, 'gewoon'], [A, 'boos']] }), punt = p.zwaard(w.hand, [[0, 14], [A, 14], [A + .2, 0], [A + .9, 0], ...h.a.slice(1)], 1, .75); for (let i = 1; i < 5; i++) { const q = meng(w.hand, punt, i / 4); p.vlam(q[0], q[1] + 4, 13, A + .2 + i * .08, { soort: i % 2 ? 'rood' : 'geel' }); } p.pop({ x: 192, kijk: -1, q: klappen(b), kop: [[0, 'gewoon'], [b, 'x']], van: .5 }); p.raak(182, 74, b, 1.6, 'geel'); p.zeg('−HP', 56, 40, A); uitleg(p, 'Bloed erin, vuur eruit', b + .5); }),
  'Brand of Castigation': S('Blood Hunter', 5, [[A, 'zwiep'], [A + .3, 'stro'], [A + .5, 'vuur'], [A + 1.4, 'schram']], (p) => { const b = A + .3, c = b + 1.2; p.grond(); vechter(p, 92, [b]); const e = p.pop({ x: 186, kijk: -1, q: [...klappen(b), [c - .2, H.zwaai1], [c, H.zwaai2], [c + .1, H.au], [c + .6, H.suf]], kop: [[0, 'boos'], [b, 'o'], [c, 'x']], van: .5 }), [x, y] = [e.borst[0], e.borst[1] + 9]; p.zet('rood', rond(x, y, 7), b + .1, .15); p.zet('rood', [[x - 4, y + 3], [x, y - 5], [x + 4, y + 3], [x - 4, y + 3]], b + .2, .12); p.raak(x, y, c, 1.7); p.zeg('slaat hij jou…', 250, 40, b + .7); uitleg(p, '…dan brandt het merk', c + .4); }),
  'Grim Psychometry': S('Blood Hunter', 5, [[A, 'adem'], [A + .8, 'duizel']], (p) => { p.grond(); const w = p.pop({ x: 96, q: H.kniel, kop: [[0, 'gewoon'], [A, 'dicht'], [A + 1.4, 'o']] }); void w; DING.zwaard(p, 126, 112, .8); for (let i = 0; i < 3; i++) p.ring(138 + i * 14, 92 - i * 13, 4 + i * 3, 3 + i * 2, A + i * .15, 'blauw', .1); p.ring(232, 60, 60, 38, A + .5, 'blauw', .4); if (p.t > A + .9) { const f = figuur(H.zwaai2, 214, 1); f.forEach((l, i) => p.zet('dun', l.map(([a, b]) => [200 + (a - 214) * .55, 88 + (b - 130) * .55]), A + .9 + i * .02, .05)); figuur(H.au, 250, -1).forEach((l, i) => p.zet('dun', l.map(([a, b]) => [250 + (a - 250) * .55, 88 + (b - 130) * .55]), A + 1 + i * .02, .05)); } p.zeg('Wat hier gebeurde…', 110, 24, A + 1.3); uitleg(p, 'Advantage op History', A + 1.6); }),
  'Dark Augmentation': S('Blood Hunter', 5, [[A, 'grom'], [A + 1, 'stap']], (p) => { loop('+5 feet, en sterkere saves')(p); }),
  'Brand of Tethering': S('Blood Hunter', 5, [[A, 'stap'], [A + .6, 'ketting']], (p) => { const b = A + .6; p.grond(); const w = p.pop({ x: 86, q: [[0, H.klaar], [b, H.klaar], [b + .15, H.trek]], kop: [[0, 'gewoon'], [b, 'boos']] }), x = [[0, 168], [A, 168], [b, 240], [b + .15, 228], [b + .6, 220]], e = p.pop({ wie: 'vijand', x, q: (t) => (t > A && t < b ? ritme(H.ren1, H.ren2, 15)(t) : baan(t, [[A, H.sta], [b, H.val], [b + .5, H.suf]])), kijk: 1, kop: [[0, 'gewoon'], [b, 'o']], van: .5 }), a = [w.hand[0], w.hand[1]], z = [e.heup[0], e.heup[1] - 8]; for (let i = 0; i < 11; i++) { const q = meng(a, z, (i + .5) / 11), slap = p.t < b ? Math.sin(i / 10 * Math.PI) * 14 : 0; p.zet('rood', rond(q[0], q[1] + slap, 4).map(([u, v]) => [u, q[1] + slap + (v - q[1] - slap) * .6]), 1 + i * .02, .04); } uitleg(p, 'Geen Dash, geen ontsnapping', b + .9); }),
  'Hardened Soul': S('Blood Hunter', 4.9, helderKlank, helder({ boos: true, tekst: 'Advantage: Charmed, Frightened' })),
  'Sanguine Mastery': S('Blood Hunter', 5.3, worpKlank, worp({ eerst: 1, dan: 10, tekst: 'Rol je Hemocraft Die opnieuw' })),
};
