// ════════════════════════════════════════════════════════════════════════════
//  DE SCHETSEN VAN DE SPECIES TRAITS
// ════════════════════════════════════════════════════════════════════════════
// Dezelfde opzet als bij de subclasses: per species een rijtje, per trait een scène
// uit `schetstoneel.js` en een paar woorden uitleg in eigen woorden. Wat maar één
// volk doet (over het plafond lopen, in je schild kruipen) heeft hier zijn eigen
// tekening. Wat bijna iedereen heeft, zoals Darkvision, staat één keer in `DEEL`: het
// ziet er toch steeds anders uit, want het poppetje ís die species en staat op zijn
// eigen plek. Hoe hij eruitziet staat in `schetsvolk.js`, waar hij woont in `DECOR`.
import { GROND, knip, meng, rond } from './schets.js?v=10';
import { boek, boekKlank, eerst, eerstKlank, erbij, erbijKlank, golf, H, helder, helderKlank, hervul, hervulKlank, keuze, keuzeKlank, lijst, lijstKlank, loop, ren, ritme, sluip, uitleg, weerstand, weerstandKlank, worp, worpKlank } from './schetspapier.js?v=11';
import { A, ander, aura, dubbel, EXTRA, indruk, inslag, kegel, leg, maak, opstaan, praat, schenk, schiet, slaan, spring, vang, vlieg, vorm, zie } from './schetstoneel.js?v=9';
import { opMaat, VOLK } from './schetsvolk.js?v=4';

const T = (eind, klank, teken) => ({ eind, klank, teken });
const skills = (tekst, rijen, o = {}) => T(5.2, lijstKlank, lijst({ rijen, tekst, ...o }));
const immuun = (tekst, o = {}) => T(5.1, helderKlank, helder({ tekst, ...o })), taai = (tekst, o = {}) => T(5.1, weerstandKlank, weerstand({ tekst, ...o })), kies = (tekst, links, rechts, a, b) => T(5.2, keuzeKlank, keuze({ links, rechts, onder: [a, b], tekst }));
const nogeens = (tekst, eerst0 = 4, dan = 16) => T(5.4, worpKlank, worp({ eerst: eerst0, dan, tekst })), plus = (tekst, plus0, a = 8, dan = 14, wie) => T(5.2, erbijKlank, erbij({ eerst: a, plus: plus0, dan, tekst, wie }));
const opnieuw = (tekst, o = {}) => T(5.2, hervulKlank, hervul({ tekst, ...o })), rap = (tekst) => T(4.9, [[A, 'stap'], [A + .6, 'stap'], [A + 1.4, 'kras']], loop(tekst)), voorop = (tekst) => T(5, eerstKlank, eerst({ tekst })), spells = (tekst, ding = 'ster') => T(5.1, boekKlank, boek({ tekst, ding }));
/** Een schets waarbij de species uitmaakt wat er staat. */
const per = (f) => { const s = f(''); return { ...s, teken: (p, wie) => f(wie).teken(p, wie) }; };
const gezicht = (b, eind = 'blij') => [[0, 'gewoon'], [b, eind]];
const veeg = (p, l, kleur, a = .7, v = 0, o) => { p.zet('inkt', [...l, l[0]], v, .16, o?.weg); p.was(l, kleur, a, v + .08, o); };

// ── Eigen scènes ─────────────────────────────────────────────────────────────
/** Wakker rusten terwijl een ander slaapt. */
const waak = (tekst, uren, { soort = 'ijs', staand, zwevend } = {}) => T(5.2, [[A + .2, 'adem'], [A + 1, 'glans']], (p) => {
  const b = A + .3, op = zwevend && p.t > A ? Math.min(5, (p.t - A) * 6) + Math.sin(p.t * 2) * 1.6 : 0; p.grond(); const w = p.pop({ x: 92, op, q: staand ? H.sta : H.zit, kop: [[0, 'gewoon'], [A, 'dicht']] });
  p.pop({ x: 196, q: H.plat, rol: 88, kop: 'dicht', wie: 'vriend', van: .5 }); p.zeg('Zzz', 270, 96, .9); p.gloed(w.x, GROND - 34, 34, 44, soort, .5, b);
  for (let i = 0; i < 7; i++) { const h = i * .9 + p.t * .8; p.stralen(w.x + 38 * Math.cos(h), GROND - 40 + 34 * Math.sin(h), .5, 3.6, b + i * .06, { n: 5 }); } leg(p, 'klok', 178, 46, b + .3); p.zeg(uren, 218, 52, b + .6); uitleg(p, tekst, b + 1);
});
/** Een rotsblok dat eigenlijk te zwaar is. */
const til = (tekst) => T(5, [[A + .3, 'adem'], [A + .9, 'val']], (p) => {
  const b = A + .35; p.grond(); const zwaar = { ...H.hurk, a: [20, -14], b: [30, -14] }, op = { ...H.brul, a: [18, -78], b: [-15, -78], k: [2, -67] }, w = p.pop({ x: 118, q: [[0, H.sta], [A - .1, H.sta], [b, zwaar], [b + .25, zwaar], [b + .7, op]], kop: [[0, 'gewoon'], [b, 'boos'], [b + 1.1, 'blij']] });
  const y0 = GROND - 21, f = p.nu([[0, 0], [b + .25, 0], [b + .7, 1]]), hy = (w.hand[1] + w.hand2[1]) / 2, [x, y] = meng([168, y0], [w.x + 2, hy - 17], f); veeg(p, [[-28, 18], [-33, -2], [-17, -19], [10, -21], [31, -7], [28, 17]].map(([a, c]) => [x + a, y + c]), 'grijs', .8, .55);
  p.pop({ x: 250, kijk: -1, wie: 'vriend', van: .6, q: [[0, H.sta], [b + .5, H.sta], [b + .8, H.bang]], kop: [[0, 'gewoon'], [b + .6, 'o']] }); if (p.t > b + .7) p.stralen(w.x, hy - 17, 38, 46, b + .7, { n: 11, soort: 'rood' }); uitleg(p, tekst, b + 1.2);
});
/** Onder een reus door. */
const tussendoor = (tekst) => T(4.9, [[A, 'stap'], [A + .4, 'stap'], [A + .8, 'zwiep']], (p) => {
  const b = A + .2, x = p.nu([[0, 44], [b, 44], [b + 1.2, 268]]); p.grond(); p.pop({ x, q: (t) => (t > b && t < b + 1.2 ? (x > 118 && x < 206 ? ritme(H.sluip1, H.sluip2, 16)(t) : ritme(H.ren1, H.ren2, 15)(t)) : t >= b + 1.2 ? H.juich : H.klaar), kop: gezicht(b + 1.2) });
  const reus = (q) => opMaat({ ...q, v: [21, 0], w: [-21, 0] }, 1.42); p.pop({ x: 162, kijk: -1, wie: 'vijand', van: .5, q: [[0, reus(H.klaar)], [b + .5, reus(H.klaar)], [b + .8, reus({ ...H.buiging, h: [0, -32], s: [6, -52], k: [16, -56], a: [12, -20], b: [2, -18] })]], kop: [[0, 'boos'], [b + .6, 'o']] });
  if (p.t > b && p.t < b + 1.2) for (const y of [92, 108]) p.streep(x - 16, y, 22); p.zeg('?', 176, 30, b + 1.1); uitleg(p, tekst, b + 1.4);
});
/** Voelen wat er verderop over de steen loopt. */
const voel = (tekst) => T(5.2, [[A + .1, 'val'], [A + .5, 'adem'], [A + 1, 'doel']], (p) => {
  const b = A + .25; p.grond(); p.pop({ x: 60, q: [[0, H.sta], [A - .1, H.sta], [b, { ...H.kniel, a: [20, -1] }]], kop: [[0, 'gewoon'], [b, 'dicht'], [b + 1.2, 'blij']] });
  if (p.t > b) for (let i = 0; i < 4; i++) { const f = ((p.t - b) * .5 + i / 4) % 1; p.zet('geel', rond(0, 0, 1).slice(1, 12).map(([a, c]) => [82 + a * f * 200, GROND + 1 + c * f * 13]).filter(([a]) => a > 4 && a < 316), -9); }
  p.muur(172, .5, 26); const v = p.t > b + .6; for (const [x, d] of [[214, 0], [262, .2]]) p.pop({ x, kijk: -1, wie: 'vijand', van: .6, soort: v ? 'inkt' : 'dun', vaag: v ? 0 : .75, q: sluip(0, 9), kop: [[0, 'gewoon'], [b + 1, 'o']] }); for (const x of [214, 262]) p.ring(x, GROND, 17, 5, b + .7); p.zeg('Tremorsense', 84, 40, b + .8); uitleg(p, tekst, b + 1.3);
});
/** Een sprong over iemand heen. */
const wip = (tekst, { hoog = 34, over = true, plus: erop, soort = 'wind' } = {}) => T(4.9, [[A + .2, 'zwiep'], [A + .9, 'stap']], (p) => {
  const b = A + .25, c = b + .75, f = knip((p.t - b) / (c - b)), boog = (g) => [meng(66, 250, g), Math.sin(g * Math.PI) * hoog]; p.grond(); const [x, op] = boog(f);
  if (over) p.pop({ x: 158, kijk: -1, wie: 'vijand', van: .5, q: [[0, H.klaar], [b, H.klaar], [b + .3, H.hurk]], kop: [[0, 'boos'], [b + .2, 'o']] });
  p.pop({ x, op, wie: 'held', q: [[0, H.klaar], [A, H.klaar], [b - .05, H.hurk], [b + .1, H.spring], [b + .4, H.bol], [c, H.hurk], [c + .4, H.juich]], kop: gezicht(c) }); if (p.t > b) p.zet({ wind: 'blauw', fee: 'rood' }[soort] || 'geel', Array.from({ length: 15 }, (_, i) => { const [a, h] = boog(i / 14 * f); return [a, GROND - 8 - h]; }), -9); p.pijl([66, GROND + 11], [250, GROND + 11], c + .1);
  if (erop) p.zeg(erop, 158, 34, c + .3); uitleg(p, tekst, c + .7);
});
/** Tegen de muur op, en verder over het plafond. */
const plafond = (tekst) => T(5.4, [[A, 'stap'], [A + .5, 'schuif'], [A + 1.1, 'schuif']], (p) => {
  const b = A + .1, c = b + .5, d = c + .6, t = p.t; p.grond(); p.zet('inkt', [[20, 11], [120, 9], [238, 11]], .5, .25); p.zet('inkt', [[238, 11], [240, 70], [238, GROND]], .7, .25); for (let i = 0; i < 6; i++) p.zet('dun', [[241, 26 + i * 17], [252 - i % 2 * 5, 25 + i * 17]], .9 + i * .03, .04);
  const x = p.nu([[0, 92], [b, 92], [c, 214], [c + .16, 234], [d, 234], [d + .2, 206], [d + 1, 142]]), op = p.nu([[0, 0], [c, 0], [c + .16, 14], [d - .1, 84], [d, 100], [d + .2, 116]]), rol = p.nu([[0, 0], [c, 0], [c + .16, -90], [d - .06, -90], [d + .16, -180]]);
  p.pop({ x, op, rol, q: (s) => (s < b ? H.klaar : s < d + 1 ? ritme(H.ren1, H.ren2, 13)(s) : { ...H.klaar, a: [16, -40], b: [6, -36] }), kop: gezicht(d + .2) });
  p.pop({ x: 62, wie: 'vijand', van: .5, q: H.klaar, kop: [[0, 'boos'], [c + .2, 'o']], kijk: [[0, 1], [d + .7, -1], [d + 1.3, 1]] }); if (t > d + .8) p.zeg('?', 62, 44, d + .8); uitleg(p, tekst, d + 1);
});
/** Weg in je schild. */
const schelp = (tekst) => T(5.1, [[A, 'schuif'], [A + .7, 'schram'], [A + 1.2, 'schram']], (p) => {
  const b = A + .15, x = 122, y = GROND, klop = [b + .6, b + 1.1]; p.grond(); p.pop({ x, q: [[0, H.klaar], [A - .1, H.klaar], [b, H.hurk]], weg: b }); const w = p.pop({ x: 196, kijk: -1, wie: 'vijand', van: .5, q: (t) => klop.reduce((q, k) => (t > k - .3 && t < k ? H.zwaai1 : t >= k && t < k + .2 ? H.zwaai2 : q), H.klaar), kop: [[0, 'boos'], [b + 1.4, 'o']] }); p.zwaard(w.hand, [[0, 14], [klop[0] - .15, -62], [klop[0], 86], [klop[0] + .2, 14], [klop[1] - .15, -62], [klop[1], 86], [klop[1] + .2, 14]], -1, .8, 30);
  const s = klop.some(k => p.t > k && p.t < k + .2) ? Math.sin(p.t * 60) * 2 : 0; if (p.t > b) { veeg(p, Array.from({ length: 13 }, (_, i) => { const h = Math.PI + i / 12 * Math.PI; return [x + s + 41 * Math.cos(h), y + 39 * Math.sin(h)]; }), 'mos', .85, b); p.zet('inkt', [[x - 14, y - 34], [x - 18, y - 14], [x - 13, y]], b + .1, .06); p.zet('inkt', [[x + 14, y - 34], [x + 18, y - 14], [x + 13, y]], b + .14, .06); p.zet('inkt', [[x - 37, y - 14], [x, y - 17], [x + 37, y - 14]], b + .18, .06); for (const d of [24, 29]) p.zet('inkt', [[x + d, y - 6], [x + d + .4, y - 3.6]], b + .5, .04); }
  for (const k of klop) p.raak(x + 38, y - 30, k, 1.2); p.zeg('+4 AC', x, 66, b + .4); uitleg(p, tekst, b + 1.6);
});
/** Door een kier die daar veel te smal voor is. */
const kier = (tekst) => T(5.2, [[A, 'plons'], [A + .6, 'schuif'], [A + 1.2, 'plons']], (p) => {
  const b = A + .2, c = b + 1.1, k = 'gif', f = knip((p.t - b - .1) / (c - b - .1)); p.grond(); for (const [a, z] of [[14, 102], [122, GROND]]) for (const x of [154, 174]) p.zet('inkt', [[x, a], [x + 1, (a + z) / 2], [x, z]], .5, .2); p.was([[154, 14], [174, 14], [174, 102], [154, 102]], 'grijs', .7, .6); p.was([[154, 122], [174, 122], [174, GROND], [154, GROND]], 'grijs', .7, .6); p.zet('inkt', [[154, 102], [174, 102]], .7, .06); p.zet('inkt', [[154, 122], [174, 122]], .7, .06);
  p.pop({ x: 78, q: [[0, H.sta], [A, H.sta], [b, H.hurk]], weg: b }); if (p.t > c) p.pop({ x: 246, van: c, duur: .08, wie: 'held', q: [[c, H.hurk], [c + .4, H.juich]], kop: 'blij' });
  if (p.t > b && p.t < c) { const x = meng(80, 244, f), smal = 1 - knip(Math.abs(x - 164) / 46), lang = meng(22, 46, smal), h = meng(19, 6.5, smal), y = meng(GROND - 12, 112, smal); veeg(p, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [x + lang * Math.cos(a), Math.min(GROND, y + h * Math.sin(a) * (1 + Math.sin(i * 2 + p.t * 9) * .1))]; }), k, .85, -9); for (const d of [4, 11]) p.zet('inkt', [[x + d, y - 2], [x + d + .4, y]], -9); }
  p.zeg('1 inch', 210, 40, b + .5); p.pijl([184, 46], [166, 100], b + .7, 'dun'); uitleg(p, tekst, c + .5);
});
/** Vallen, en dan opzij wegzweven. */
const glij = (tekst, vlies = 'vlerken') => T(5, [[A, 'stap'], [A + .4, 'vleugel'], [A + 1.6, 'stap']], (p) => {
  const b = A + .3, c = b + 1.2, x = p.nu([[0, 40], [A, 40], [b, 68], [b + .3, 96], [c, 246]]), op = p.nu([[0, 44], [b, 44], [b + .3, 27], [c - .1, 5], [c, 0]]); p.grond(); veeg(p, [[4, GROND], [6, 87], [56, 86], [62, 104], [58, GROND]], 'umber', .7, .4);
  const w = p.pop({ x, op, q: [[0, H.sta], [A, H.sta], [b, H.spring], [b + .3, H.val], [c - .1, H.val], [c, H.hurk], [c + .4, H.juich]], kop: [[0, 'gewoon'], [b, 'o'], [b + .4, 'blij']] }); if (p.t > b + .25 && p.t < c + .1) EXTRA[vlies](p, w, b + .25); if (p.t > b + .3 && p.t < c) for (const y of [62, 78]) p.streep(x - 34, y, 26); p.zeg('0 damage', 168, 48, c + .2); uitleg(p, tekst, c + .5);
});
/** Kop omlaag, en erin. */
const ram = (tekst, { aanloop = true, doet = 'duw', plus: erop, soort, roep: kreet } = {}) => T(4.9, [[A, 'stap'], [A + .6, 'stro'], [A + .65, 'val']], (p) => {
  const b = A + .6, laag = { h: [-3, -30], s: [14, -43], k: [27, -42], a: [2, -26], b: [-4, -30], v: [17, 0], w: [-17, 0] }, stoot = { ...laag, h: [5, -31], s: [22, -47], k: [34, -52] }; p.grond(); const x = p.nu([[0, aanloop ? 44 : 118], [A, aanloop ? 44 : 118], [b, 148], [b + .5, 146]]);
  p.pop({ x, q: (t) => (t < A ? H.klaar : t < b - .1 ? (aanloop ? { ...ritme(H.ren1, H.ren2, 15)(t), s: laag.s, k: laag.k } : laag) : p.nu([[b - .1, laag], [b, stoot], [b + .25, stoot], [b + .6, H.klaar]])), kop: [[0, 'boos'], [b + .7, 'blij']] }); if (aanloop && p.t > A && p.t < b) for (const y of [84, 100]) p.streep(x - 22, y, 30);
  ander(p, 200, doet, b); p.raak(190, 80, b, 1.7); if (soort) inslag(p, 194, 80, b, soort); if (erop) p.zeg(erop, 262, 44, b + .4, Infinity, 100); if (kreet) p.zeg(kreet, 60, 38, A, b + .8); uitleg(p, tekst, b + 1);
});
/** Je arm is langer dan zij denken. */
const verreik = (tekst) => T(5, [[A + .3, 'zwiep'], [A + .5, 'stro']], (p) => {
  const b = A + .5, ver = { ...H.zwaai2, a: [66, -52] }; p.grond(); const w = p.pop({ x: 92, q: [[0, H.klaar], [b - .25, H.klaar], [b - .12, H.zwaai1], [b, ver], [b + .5, ver], [b + .9, H.klaar]], kop: [[0, 'boos'], [b + 1, 'blij']] }); p.zwaard(w.hand, [[0, 14], [b - .25, 14], [b - .12, -60], [b, 88], [b + .5, 88], [b + .9, 14]], 1, .8, 34);
  ander(p, 208, 'au', b); p.raak(196, 78, b, 1.6); p.zet('dun', [[92, GROND + 11], [146, GROND + 11]], .9, .1); p.pijl([146, GROND + 11], [204, GROND + 11], b + .3); p.zeg('+5 feet', 150, 36, b + .4); uitleg(p, tekst, b + 1);
});
/** Een slurf die doet wat een hand doet. */
const slurf = (tekst) => T(5, [[A + .1, 'adem'], [A + .7, 'glans']], (p) => {
  const b = A + .3; p.slurf = true; p.grond(); const w = p.pop({ x: 96, q: H.sta, kop: gezicht(b + .8) }), f = p.nu([[0, 0], [b, 0], [b + .5, 1], [b + .9, .55]]), [x, y] = w.hoofd([9, 1]), e = p.nu([[0, [x + 8, y + 24]], [b, [x + 8, y + 24]], [b + .5, [196, 92]], [b + 1, [162, 44]]]);
  const l = Array.from({ length: 11 }, (_, i) => { const g = i / 10; return [meng(x, e[0], g) + Math.sin(g * Math.PI) * 8 * (1 - f), meng(y, e[1], g) + Math.sin(g * Math.PI) * (12 + 10 * f)]; }); p.was(l, 'grijs', .85, .9, { dik: 7 }); for (const d of [-3, 3]) p.zet('inkt', l.map(([a, c]) => [a, c + d]), .9, .2);
  p.zet('inkt', [[178, GROND], [180, 106], [226, 106], [228, GROND]], .6, .2); p.was([[178, 106], [228, 106], [228, GROND], [178, GROND]], 'umber', .6, .7); leg(p, 'sleutel', p.t > b + .5 ? e[0] + 12 : 206, p.t > b + .5 ? e[1] : 97, .9); uitleg(p, tekst, b + 1.3);
});
/** Vier handen, vier dingen. */
const vierhandig = (tekst) => T(5, [[A + .1, 'schuif'], [A + .5, 'schuif'], [A + .9, 'glans']], (p) => {
  const b = A + .2; p.grond(); const w = p.pop({ x: 160, q: [[0, H.sta], [A, H.sta], [b, { ...H.juich, a: [33, -66], b: [-33, -66] }]], kop: gezicht(b + .7) }); if (p.t > b) for (const s of [-1, 1]) { const e = [160 + 31 * s, 96 + Math.sin(p.t * 5 + s) * 2], l = [[160 + 3 * s, 86], [160 + 19 * s, 104], e]; p.was(l, 'mos', .8, b + .15, { dik: 5 }); p.zet('inkt', l, b + .15, .1); }
  leg(p, 'zwaard', w.hand[0] + 8, w.hand[1] - 6, b + .2); leg(p, 'schild', w.hand2[0] - 10, w.hand2[1] - 2, b + .35); leg(p, 'fles', 204, 90, b + .5); leg(p, 'sleutel', 112, 96, b + .65); p.zeg('Light', 262, 50, b + .8); uitleg(p, tekst, b + 1.1);
});
/** Hij staat er nog, maar niemand ziet hem. `achter`: iemand om je achter te verstoppen. */
const verstop = (tekst, { achter, blad, plus: erop } = {}) => T(5, [[A, 'adem'], [A + .9, 'duizel']], (p) => {
  const b = A + .2, x = p.nu([[0, 84], [A, 84], [b + .3, achter ? 118 : 84]]), stil = p.t > b; p.grond();
  p.pop({ x, soort: stil ? 'dun' : 'inkt', vaag: stil ? .55 : 0, van: stil ? -9 : .25, wie: 'held', q: [[0, H.sta], [A, H.sta], [b + .3, H.hurk]], kop: gezicht(b + .8) }); if (achter) p.pop({ x: 134, wie: 'vriend', van: .5, q: opMaat(H.klaar, 1.05) }); if (blad) for (const [a, h] of [[58, 22], [70, 34], [86, 27], [100, 35], [112, 21]]) { p.zet('geel', [[a, GROND], [a + 3 + Math.sin(p.t * 3 + a) * 2, GROND - h]], b, .1); leg(p, 'blad', a + 4, GROND - h, b + .1); }
  const kijkt = p.t > b + .6; p.pop({ x: 238, wie: 'vijand', van: .5, kijk: [[0, -1], [b + 1, 1], [b + 1.6, -1]], q: [[0, H.klaar], [b + .4, H.klaar], [b + .7, { ...H.sta, a: [12, -72] }]], kop: [[0, 'boos'], [b + .5, 'o']] }); if (kijkt) { p.zeg('?', 224, 40, b + .7); p.zeg('?', 254, 46, b + 1); } if (erop) p.zeg(erop, x - 6, 48, b + .8, Infinity, 100); uitleg(p, tekst, b + 1.4);
});
/** Onder water. */
const duik = (tekst, { plus: erop, vis, koud } = {}) => T(5, [[A - .2, 'plons'], [A + .8, 'plons']], (p) => {
  const b = A, x = p.nu([[0, 74], [A, 74], [4.6, 128]]), y = 26 + Math.sin(p.t * 2) * 3; p.was([[4, 42], [90, 40], [200, 43], [316, 41], [316, 138], [4, 138]], koud ? 'ijs' : 'zee', .34, .2, { licht: true }); golf(p, 40, .3, 8, 312); p.zet('dun', [[8, GROND + 4], [160, GROND + 6], [312, GROND + 3]], .2, .2); for (const a of [22, 34, 304]) p.zet('geel', Array.from({ length: 5 }, (_, i) => [a + Math.sin(i * .9 + p.t * 2 + a) * 4, GROND + 3 - i * 6]), .7, .2);
  const w = p.pop({ x, op: y, rol: 76, om: -34, q: ritme(H.ren1, H.ren2, 6), kop: gezicht(b + .6) }); for (let i = 0; i < 6; i++) { const f = (p.t * .6 + i / 6) % 1; if (p.t > .9 && i < 5) p.zet('blauw', rond(w.kop[0] + 8 + Math.sin(f * 9 + i) * 4 + i * 2, meng(w.kop[1] - 8, 46, f), 1.4 + f * 1.8), -9); }
  if (vis) for (const [a, h, s] of [[270, 74, 1], [292, 98, .8]]) { const q = a - knip((p.t - b) / 1.4) * 22, l = [[-13, 0], [-3, -7], [8, -4], [15, -8], [13, 0], [15, 7], [8, 4], [-3, 6]].map(([m, n]) => [q + m * s, h + n * s + Math.sin(p.t * 3 + a) * 2]); veeg(p, l, 'oranje', .8, .7); p.zet('inkt', [[q - 7 * s, h - 1], [q - 6.4 * s, h + .4]], .8, .04); } else leg(p, 'klok', 262, 74, b + .2);
  if (erop) p.zeg(erop, vis ? 262 : 262, vis ? 60 : 102, b + .6, Infinity, 104); uitleg(p, tekst, b + 1.2);
});
/** De weg uit een doolhof, zonder te zoeken. */
const doolhof = (tekst) => T(5.2, [[A + .2, 'kras'], [A + .8, 'kras'], [A + 1.6, 'doel']], (p) => {
  const b = A + .2; p.grond(); p.pop({ x: 62, q: [[0, H.sta], [A, H.sta], [b, H.wijs]], kop: gezicht(b + 1.2) }); p.zet('wapen', [[126, 24], [300, 24], [300, 124], [126, 124], [126, 24]], .5, .4);
  [[[126, 48], [174, 48], [174, 76]], [[150, 124], [150, 74], [150, 70]], [[198, 24], [198, 100], [172, 100]], [[222, 124], [222, 50], [246, 50]], [[246, 76], [274, 76], [274, 48]], [[246, 100], [246, 76]], [[274, 124], [274, 100], [300, 100]]].forEach((l, i) => p.zet('inkt', l, .8 + i * .08, .1));
  p.zet('rood', [[136, 118], [138, 62], [162, 62], [161, 112], [210, 111], [210, 37], [286, 36], [287, 88], [260, 88], [260, 118]], b, 1.1); leg(p, 'ster', 260, 112, b + 1.1); p.pijl([110, 68], [110, 34], .9); p.zeg('N', 110, 90, 1); uitleg(p, tekst, b + 1.4);
});
/** Er komt een droom langs, maar niet bij jou. */
const droomloos = (tekst) => T(5.2, [[A, 'adem'], [A + .8, 'schram'], [A + 1.5, 'glans']], (p) => {
  const b = A + .8, x = p.nu([[0, 262], [A, 262], [b, 196], [b + .4, 236], [b + 1, 300]]), w = [150, 100]; p.grond(); p.pop({ x: 92, q: H.plat, rol: 88, kop: [[0, 'dicht'], [b + .4, 'dicht']], wie: 'held' }); leg(p, 'spook', x, 68 + Math.sin(p.t * 3) * 3, .6); if (p.t > A) p.zet('blauw', Array.from({ length: 14 }, (_, i) => { const h = Math.PI + i / 13 * Math.PI; return [w[0] - 20 + 62 * Math.cos(h), GROND + 78 * Math.sin(h)]; }), A + .1, .4); p.raak(188, 74, b, 1.4, 'blauw'); p.zeg('Dream', 262, 34, 1, b); leg(p, 'boek', 112, 34, b + .7); p.zeg('+ 1 skill', 176, 40, b + .8, Infinity, 90); uitleg(p, tekst, b + 1.2);
});
/** Een klap die op je huid stukloopt. */
const pantser = (tekst, ac, extra = 'schubben') => T(5, [[A + .2, 'schot'], [A + .5, 'schram'], [A + 1.1, 'schram']], (p) => {
  const b = A + .5, c = b + .6; p.grond(); const w = p.pop({ x: 104, q: [[0, H.sta], [A, H.sta], [A + .3, H.brul], [c + .4, H.brul], [c + .7, H.klaar]], kop: gezicht(c + .4) }); if (extra === 'plaat') { const [a, b] = w.borst, [c, d] = w.heup; p.zet('inkt', [[a - 9, b - 1], [a + 9, b - 1], [c + 8, d + 3], [c - 8, d + 3], [a - 9, b - 1]], .9, .15); p.was([[a - 9, b - 1], [a + 9, b - 1], [c + 8, d + 3], [c - 8, d + 3]], 'grijs', .9, .95); p.zet('inkt', [[a, b - 1], [c, d + 3]], 1.05, .06); } else if (extra) EXTRA[extra](p, w, .9); p.pop({ x: 256, kijk: -1, wie: 'vijand', van: .5, q: [[0, H.klaar], [b - .4, H.gooi1], [b - .22, H.gooi2], [c - .4, H.gooi1], [c - .22, H.gooi2], [c + .5, H.klaar]], kop: [[0, 'boos'], [c + .2, 'o']] });
  for (const [k, y] of [[b, 78], [c, 90]]) { p.schicht([232, 70], [122, y], k - .22, .22, 'ketst'); p.raak(120, y, k, 1.2, 'geel'); } p.zeg(ac, 178, 40, c + .3); uitleg(p, tekst, c + .7);
});
/** Wat voor wezen je bent. */
const soortwezen = (type, ook) => T(4.8, [[A, 'kaart'], [A + .5, 'kras'], [A + 1, 'doel']], (p) => {
  const b = A + .15; p.grond(); p.pop({ x: 88, q: [[0, H.sta], [A, H.sta], [b, H.wijs], [b + 1, H.juich]], kop: gezicht(b + .8) }); p.zet('wapen', [[152, 44], [298, 40], [296, 108], [154, 110], [152, 44]], .5, .35); p.zet('inkt', [[222, 110], [223, GROND]], .8, .06); p.zeg(type, 225, ook ? 70 : 82, b); if (ook) p.zeg(`en ook ${ook}`, 225, 95, b + .5, Infinity, 124); p.stralen(225, 75, 80, 88, b + .8, { n: 4, a: -22, b: 22 }); uitleg(p, ook ? `Spells zien je als ${type}` : `Je telt als ${type}`, b + 1.1);
});
/** Een ruk aan de klok in je hoofd: je valt neer en weigert te slapen. */
const wakker = (tekst) => T(5, [[A, 'duizel'], [A + .9, 'doel']], (p) => { const b = A + .9; p.grond(); const w = p.pop({ x: 150, q: [[0, H.suf], [A + .3, H.suf], [A + .7, H.moe], [b, H.moe], [b + .3, H.juich]], kop: [[0, 'dicht'], [b, 'blij']] }); p.zeg('Zzz', w.kop[0] + 38, 50, .9, b); p.raak(w.kop[0], w.kop[1], b, 2, 'geel'); p.zeg('Unconscious', 244, 78, 1.0, b); if (p.t > b) p.zeg('Toch niet!', 236, 62, b + .1); uitleg(p, tekst, b + .7); });
/** Spieken bij wie je vroeger was. */
const vroeger = (tekst) => T(5.2, [[A, 'adem'], [A + .7, 'rol'], [A + 1.3, 'doel']], (p) => { const b = A + .2; p.grond(); const w = p.pop({ x: 82, q: [[0, H.sta], [A, H.sta], [b, H.hef], [b + 1, H.juich]], kop: [[0, 'gewoon'], [A, 'dicht'], [b + 1.1, 'blij']] }); p.gloed(144, 78, 30, 44, 'ijs', .6, b); p.pop({ x: 146, soort: 'blauw', van: b, duur: .3, q: ritme(H.sta, H.wijs, 3), kop: 'blij' }); p.zet('blauw', Array.from({ length: 9 }, (_, i) => [meng(w.kop[0] + 10, 136, i / 8), w.kop[1] + Math.sin(i + p.t * 5) * 3]), b + .2, .2); p.d20(238, 82, 26, p.t < b + 1.1 ? 9 : 13, .8); p.zeg('+1d6', 284, 48, b + .6); p.raak(238, 82, b + 1.1, 2.4); uitleg(p, tekst, b + 1.5); });

// ── Wat veel species delen ───────────────────────────────────────────────────
const GROET = { Aarakocra: 'Kriiie!', Tabaxi: 'Mrauw!', Bugbear: 'Grrmf.', Centaur: 'Hinnik!', Goblin: 'Hihihi!', Hobgoblin: 'Geef acht!', Kobold: 'Yip yip!', Leonin: 'Roaar!', Lizardfolk: 'Sssjaa.', Loxodon: 'Toeoet!', Minotaur: 'Snuif.', Owlin: 'Oehoe!', 'Yuan-ti': 'Ssssalut', 'Thri-kreen': 'Klik-klak', Plasmoid: 'Blub.', Kenku: 'Kra!', Autognome: 'Bliep!', Fairy: 'Tingeling', Harengon: 'Snuffel?', Hadozee: 'Oe-aa!', 'Half-Orc': 'Grom!', Triton: 'Blub blub', 'Sea Elf': 'Blub blub', Duergar: 'Hrmpf.', 'Deep Gnome': 'Psst!', Githyanki: 'Tch.', Tortle: 'Ho… i…', Tiefling: 'Saluut!', Satyr: 'Proost!' };
const WEZENS = { Centaur: ['Fey'], Fairy: ['Fey'], Autognome: ['Construct'], Bugbear: ['Humanoid', 'goblinoid'], Goblin: ['Humanoid', 'goblinoid'], Hobgoblin: ['Humanoid', 'goblinoid'], 'Deep Gnome': ['Humanoid', 'gnome'], Duergar: ['Humanoid', 'dwarf'], Eladrin: ['Humanoid', 'elf'], 'Sea Elf': ['Humanoid', 'elf'], 'Shadar-kai': ['Humanoid', 'elf'], 'Astral Elf': ['Humanoid', 'elf'] };
const DEEL = {
  Darkvision: zie('Zien in het donker', { wat: 'donker', soort: 'maan' }),
  Languages: per((wie) => praat('Meer dan één taal', { a: 'Hallo!', b: GROET[wie] || 'Gegroet!' })),
  'Creature Type': per((wie) => soortwezen(...(WEZENS[wie] || ['Humanoid']))),
  'Fey Ancestry': immuun('Advantage tegen Charmed'),
  Trance: waak('Mediteren in plaats van slapen', '4 uur', { zwevend: true }),
  'Keen Senses': per((wie) => (wie === 'Elf' || !wie ? skills('Kies een skill erbij', ['Insight', 'Perception', 'Survival'], { vink: 1 }) : zie('Perception: jij merkt het op', { wat: 'verborgen' }))),
  'Powerful Build': til('Dragen alsof je groter bent'),
  'Hold Breath': per((wie) => duik('Je adem inhouden', { plus: wie === 'Lizardfolk' ? '15 minuten' : '1 uur' })),
  Amphibious: duik('Ademen in lucht en water', { vis: true }),
  'Natural Armor': per((wie) => pantser(wie === 'Tortle' ? 'Je schild is je harnas' : 'Je huid is je harnas', `AC ${wie === 'Tortle' ? '17' : wie === 'Loxodon' ? '12 + Constitution' : '13 + Dexterity'}`, wie === 'Lizardfolk' ? 'schubben' : '')),
  'Magic Resistance': nogeens('Advantage op saves tegen spells', 5, 17),
  'Sentry’s Rest': waak('Stilstaan, maar klaarwakker', '6 uur', { staand: true, soort: 'goud' }),
  'Specialized Design': maak('Gemaakt voor dit werk', { dingen: ['hamer', 'sleutel'], op: 'aambeeld', soort: 'steen' }),
  'Relentless Endurance': opstaan('Van 0 terug naar 1 HP', { soort: 'bloed' }),
  'Nature’s Intuition': skills('Kies uit wat de natuur je leert', ['Animal Handling', 'Nature', 'Survival'], { vink: 2 }),
  Claws: slaan('Je klauwen zijn je wapen', { wapen: 'klauw', n: 2, plus: 'Slashing' }),
  'Skill Versatility': kies('Vrije keus uit alle skills', 'boek', 'hamer', 'een skill', 'of een tool'),
  'Psychic Resilience': taai('Resistance tegen Psychic', { soort: 'rood' }),
  'Dwarven Resilience': immuun('Poison krijgt je niet klein', { boos: true }),
  'Poison Resilience': immuun('Poison krijgt je niet klein', { boos: true }),
  'Necrotic Resistance': taai('Resistance tegen Necrotic', { soort: 'inkt' }),
  'Hellish Resistance': taai('Fire doet maar de helft', { soort: 'geel' }),
  Appearance: vorm('Een Tiefling als geen ander', { extra: ['gewei'], soort: 'vuur' }),
};

// ── Per species, en daarna per variant ───────────────────────────────────────
const adem = (kleur, soort, wat) => ({ [`${kleur} Breath Weapon`]: kegel(`Je ademt ${wat}`, { soort, plus: wat }), [`${wat} Damage Resistance`]: taai(`Resistance tegen ${wat}`, { schub: true, soort: { ijs: 'blauw', bliksem: 'blauw' }[soort] || 'geel' }) });
const ALLES = {
  Drow: { 'Elven Lineage': aura('Faerie Fire en Darkness', { soort: 'geest', vrienden: 0, vijanden: 2, ding: 'ster' }) },
  'High Elf': { 'Elven Lineage': spells('Elke dag een cantrip naar keuze', 'staf') },
  'Wood Elf': { 'Elven Lineage': rap('Sneller, en je laat geen spoor na') },
  'Forest Gnome': { 'Gnomish Lineage': praat('Praten met dieren', { met: 'dier', a: 'Psst, jij!', b: 'Woef?' }) },
  'Rock Gnome': { 'Gnomish Lineage': maak('Een speeltje dat echt werkt', { dingen: ['tandwiel', 'noot', 'vlam'], soort: 'tijd' }) },
  'Cloud Giant': { 'Giant Ancestry: Cloud’s Jaunt': spring('In een wolk 30 feet verder', { soort: 'wind' }) },
  'Frost Giant': { 'Giant Ancestry: Frost’s Chill': slaan('Koud, en 10 feet trager', { soort: 'ijs', gloei: true, plus: '+1d6 Cold', doet: 'krimp' }) },
  'Hill Giant': { 'Giant Ancestry: Hill’s Tumble': slaan('Eén klap, en hij ligt', { wapen: 'vuist', doet: 'om', plus: 'Prone' }) },
  'Fire Giant': { 'Giant Ancestry: Fire’s Burn': slaan('Je klap staat in brand', { soort: 'vuur', gloei: true, plus: '+1d10 Fire' }) },
  'Stone Giant': { 'Giant Ancestry: Stone’s Endurance': vang('Je huid wordt even steen', { zelf: true, met: 'steen', soort: 'steen', plus: '−1d12', half: true }) },
  'Storm Giant': { 'Giant Ancestry: Storm’s Thunder': vang('Wie jou raakt, krijgt de donder', { zelf: true, met: 'hand', soort: 'donder', terug: 'bliksem', plus: '1d8' }) },
  Ghostwise: { 'Silent Speech': praat('Fluisteren in iemands hoofd', { gedachte: true, a: 'Psst…', b: 'Huh?' }) },
  Lotusden: { 'Child of the Wood': spells('Spells van bloem en rank', 'blad'), Timberwalk: verstop('Geen spoor in het struikgewas', { blad: true }) },
  Abyssal: { 'Fiendish Legacy': schiet('Poison Spray, en later nog meer', { wat: 'straal', soort: 'gif', plus: 'Poison' }) },
  Chthonic: { 'Fiendish Legacy': schiet('Chill Touch, en later nog meer', { wat: 'straal', soort: 'dood', plus: 'Necrotic' }) },
  Infernal: { 'Fiendish Legacy': schiet('Fire Bolt, en later nog meer', { soort: 'vuur', plus: 'Fire' }) },
  Asmodeus: { 'Infernal Legacy': vang('Hellish Rebuke: brand jij maar', { zelf: true, met: 'hand', soort: 'vuur', terug: 'vuur' }) },
  Baalzebul: { 'Legacy of Maladomini': schiet('Ray of Sickness: Poisoned', { wat: 'straal', soort: 'gif', doet: 'suf' }) },
  Dispater: { 'Legacy of Dis': vorm('Disguise Self: wie, ik?', { extra: ['masker'], soort: 'schaduw' }) },
  Fierna: { 'Legacy of Phlegethos': indruk('Iedereen vindt je aardig', { hoe: 'hart', soort: 'fee', houding: 'wijs' }) },
  Glasya: { 'Legacy of Malbolge': verstop('Invisibility, na wat trucjes') },
  Levistus: { 'Legacy of Stygia': vang('Armor of Agathys: koude huid', { zelf: true, met: 'sneeuw', soort: 'ijs', terug: 'ijs' }) },
  Mammon: { 'Legacy of Minauros': spells('Je goud zweeft achter je aan', 'muntje') },
  Mephistopheles: { 'Legacy of Cania': kegel('Burning Hands en Flame Blade', { soort: 'vuur' }) },
  Zariel: { 'Legacy of Avernus': slaan('Je wapen brandt mee', { soort: 'vuur', gloei: true, plus: 'Smite' }) },
  'Devil’s Tongue': { 'Devil’s Tongue': indruk('Woorden die pijn doen', { hoe: 'krimp', soort: 'geest', roep: 'Prutser!', houding: 'wijs' }) },
  Hellfire: { Hellfire: kegel('Vuur uit je blote handen', { soort: 'vuur', plus: 'Fire' }) },
  Winged: { Winged: vlieg('Vleugels als een vleermuis', { vleugel: 'vlerken', plus: '30 feet' }) },
  Black: adem('Black', 'zuur', 'Acid'), Blue: adem('Blue', 'bliksem', 'Lightning'), Brass: adem('Brass', 'vuur', 'Fire'), Bronze: adem('Bronze', 'bliksem', 'Lightning'), Copper: adem('Copper', 'zuur', 'Acid'), Gold: adem('Gold', 'vuur', 'Fire'), Green: adem('Green', 'gif', 'Poison'), Red: adem('Red', 'vuur', 'Fire'), Silver: adem('Silver', 'ijs', 'Cold'), White: adem('White', 'ijs', 'Cold'),
  'Air Genasi': { 'Lightning Resistance': taai('Resistance tegen Lightning', { soort: 'blauw' }), 'Mingle with the Wind': vlieg('Meedrijven op de wind', { vleugel: '', soort: 'wind' }), 'Unending Breath': duik('Nooit meer happen naar adem', { plus: 'zo lang je wilt' }) },
  'Earth Genasi': { 'Earth Walk': rap('Over puin, zonder te vertragen'), 'Merge with Stone': vorm('Blade Ward: hard als steen', { extra: ['schubben', 'schild'], soort: 'steen' }) },
  'Fire Genasi': { 'Fire Resistance': taai('Resistance tegen Fire', { soort: 'geel' }), 'Reach to the Blaze': vorm('Vlammen in je handen', { extra: ['vuur'], soort: 'vuur', doet: 'krimp' }) },
  'Water Genasi': { 'Acid Resistance': taai('Resistance tegen Acid', { soort: 'geel' }), 'Call to the Wave': vorm('Het water komt als je roept', { extra: ['water'], soort: 'zee' }), Speed: duik('Zwemmen zo snel als je loopt', { vis: true, plus: '30 feet' }) },
  'Aquatic Elf Descent': { 'Variant Feature (Choose 1)': duik('Skills, of zwemmen als een vis', { vis: true }) },
  'Drow Descent': { 'Variant Feature (Choose 1)': kies('Skills, of magie van de Drow', 'boek', 'ster', 'Skills', 'Drow Magic') },
  'Moon Elf or Sun Elf Descent': { 'Variant Feature (Choose 1)': kies('Skills, wapens of een cantrip', 'zwaard', 'staf', 'Wapens', 'Cantrip') },
  'Wood Elf Descent': { 'Variant Feature (Choose 1)': kies('Skills, wapens of snelle voeten', 'boog', 'laars', 'Wapens', 'Speed') },

  Human: { Resourceful: opnieuw('Uitgerust? Heroic Inspiration', { ding: 'ster', n: 1, vol: 0, erbij: 1, bij: 'rust' }), Skillful: skills('Kies er zelf een skill bij', ['Arcana', 'Medicine', 'Stealth'], { vink: 1 }), Versatile: kies('Een Origin feat naar keuze', 'noot', 'zwaard', 'Musician', 'Savage Attacker') },
  Elf: { 'Elven Lineage': kies('Van welke elven stam je af?', 'maan', 'blad', 'Drow', 'Wood Elf') },
  Dwarf: { 'Dwarven Toughness': schenk('Elk level 1 HP extra', { n: 0, zelf: true, ding: 'hart', soort: 'bloed', plus: '+1 per level' }), Stonecunning: voel('Voelen wie er over steen loopt') },
  Halfling: { Brave: immuun('Advantage tegen Frightened', { boos: true }), 'Halfling Nimbleness': tussendoor('Tussen grote benen door'), Luck: nogeens('Een 1? Gooi maar opnieuw', 1, 15), 'Naturally Stealthy': verstop('Verstopt achter een ander', { achter: true }) },
  Dragonborn: { 'Breath Weapon': kegel('Een adem in plaats van een slag', { soort: 'vuur', plus: '1d10' }), 'Damage Resistance': taai('Resistance, net als je draak', { schub: true, soort: 'rood' }), 'Draconic Ancestry': vorm('Welke draak zit er in jou?', { extra: ['schubben'], soort: 'vuur' }), 'Draconic Flight': vlieg('Vleugels van magie, 10 minuten', { vleugel: 'vlerken', soort: 'kracht' }) },
  Gnome: { 'Gnomish Lineage': kies('Bos of steen?', 'poot', 'tandwiel', 'Forest Gnome', 'Rock Gnome'), 'Gnomish Cunning': nogeens('Advantage op mentale saves', 6, 18) },
  Orc: { 'Adrenaline Rush': beideRen('Dash, en Temporary HP erbij') },
  Tiefling: { 'Otherworldly Presence': indruk('Thaumaturgy: maak maar indruk', { hoe: 'krimp', soort: 'vuur', roep: 'BEEF!' }), 'Fiendish Legacy': kies('Uit welke afgrond kom jij?', 'vlam', 'schedel', 'Infernal', 'Chthonic') },
  Goliath: { 'Large Form': vorm('Tien minuten lang een reus', { groot: true, extra: ['spieren'], soort: 'steen', doet: 'krimp' }) },
  Aasimar: { 'Celestial Resistance': taai('Necrotic en Radiant: de helft', { soort: 'geel' }), 'Healing Hands': schenk('Eén aanraking geneest', { ding: 'hart', eerst: 'moe', plus: 'd4’s' }), 'Light Bearer': schiet('De cantrip Light hoort bij je', { soort: 'licht', doet: 'krimp' }), 'Celestial Revelation': vorm('Een minuut lang een engel', { extra: ['veren', 'gloed'], soort: 'licht' }) },
  Aarakocra: { Talons: slaan('Je klauwen zijn je wapen', { wapen: 'klauw', plus: '1d6' }), Flight: vlieg('Vliegen, zo snel als je loopt'), 'Wind Caller': indruk('Gust of Wind blaast ze om', { hoe: 'duw', soort: 'wind', houding: 'brul' }) },
  Tabaxi: { 'Cat’s Claws': slaan('Uithalen als een kat', { wapen: 'klauw', n: 2, plus: '1d6' }), 'Cat’s Talents': skills('Niets ontgaat je', ['Perception', 'Stealth']), 'Feline Agility': rap('Eén beurt twee keer zo snel') },
  Khoravar: { 'Fey Gift': spells('Een cantrip die je mag wisselen', 'ster'), 'Lethargy Resilience': wakker('Jij blijft bij bewustzijn') },
  Bugbear: { 'Long-Limbed': verreik('Je arm reikt verder'), Sneaky: verstop('Groot, maar toch ongezien', { blad: true, plus: 'Stealth' }), 'Surprise Attack': slaan('Wie nog niet aan de beurt was', { plus: '+2d6', doet: 'au', roep: 'Verrassing!' }) },
  Centaur: { Charge: ram('Aanrennen en natrappen', { doet: 'duw', plus: 'Hooves' }), 'Equine Build': til('Een rug die veel kan dragen'), 'Natural Affinity': skills('Eén skill uit de natuur', ['Animal Handling', 'Nature', 'Survival'], { vink: 1 }), Hooves: slaan('Je hoeven zijn je wapen', { wapen: 'vuist', plus: '1d6', doet: 'duw' }) },
  Changeling: { 'Changeling Instincts': skills('Twee skills om te overtuigen', ['Deception', 'Insight', 'Persuasion'], { vink: 2 }), Shapechanger: vorm('Een ander gezicht en een andere stem', { extra: ['masker'], soort: 'fee' }) },
  'Deep Gnome': { 'Svirfneblin Camouflage': verstop('Eén met de rots', { plus: 'Advantage' }), 'Gnomish Magic Resistance': nogeens('Advantage tegen spells', 6, 18), 'Gift of the Svirfneblin': vorm('Disguise Self en Nondetection', { extra: ['masker'], soort: 'schaduw' }) },
  Dhampir: { 'Spider Climb': plafond('Lopen over het plafond'), 'Trace of Undeath': taai('Resistance tegen Necrotic', { soort: 'inkt' }), 'Vampiric Bite': beet('Zijn bloed maakt je sterker', 'HP of een bonus') },
  Duergar: { 'Psionic Fortitude': immuun('Niet Charmed, niet Stunned'), 'Duergar Magic': vorm('Enlarge: van klein naar groot', { groot: true, extra: ['gloed'], soort: 'schaduw', doet: 'krimp' }) },
  Duskling: { 'Enhanced Jump': wip('Verder en hoger springen', { plus: '+10 feet' }), 'Inner Magic': vorm('Kies elke dag een gave', { extra: ['sporen'], soort: 'geest' }) },
  Eladrin: { 'Fey Step': spring('30 feet, dwars door de Feywild', { soort: 'fee' }) },
  Fairy: { 'Fairy Magic': aura('Faerie Fire: ze lichten op', { soort: 'fee', vrienden: 0, vijanden: 2, ding: 'ster' }), Flight: vlieg('Vliegen op je eigen vleugels', { vleugel: '', soort: 'fee' }) },
  Firbolg: { 'Speech of Beast and Leaf': praat('Ook de bomen verstaan je', { met: 'boom', a: 'Hoi, boom', b: 'Ritsel' }), 'Hidden Step': spring('Eén beurt lang onzichtbaar', { soort: 'natuur', onzichtbaar: true, ontwijk: true }), 'Firbolg Magic': vorm('Detect Magic en Disguise Self', { extra: ['masker'], soort: 'natuur' }) },
  Giff: { 'Firearms Mastery': schiet('Vuurwapens zijn je tweede natuur', { soort: 'vuur', n: 2, plus: 'Boem!' }), 'Astral Spark': slaan('Een vonk uit de sterren erbij', { soort: 'kracht', gloei: true, plus: '+Force' }), 'Hippo Build': til('Advantage op alles met Strength') },
  Githyanki: { 'Astral Knowledge': kies('Elke dag een skill en een tool', 'boek', 'hamer', 'een skill', 'en een tool'), 'Githyanki Psionics': spells('Mage Hand, Jump en Misty Step', 'hand') },
  Githzerai: { 'Githzerai Psionics': vang('Shield, met je gedachten', { zelf: true, met: 'hand' }), 'Mental Discipline': immuun('Niet Charmed, niet Frightened') },
  Goblin: { 'Fury of the Small': klein('Groter dan jij? Dan doet het meer'), 'Nimble Escape': vluchtig('Weg is weg, als Bonus Action') },
  'Half-Orc': { Menacing: indruk('Intimidation gaat vanzelf', { hoe: 'bang', roep: 'Grrr!' }), 'Savage Attacks': slaan('Een crit doet nog meer', { plus: 'extra die', roep: 'Critical Hit' }) },
  Harengon: { 'Hare-Trigger': voorop('Jij bent als eerste weg'), 'Leporine Senses': zie('Perception: jij hoort alles', { wat: 'verborgen', ding: 'oor' }), 'Rabbit Hop': wip('Eroverheen, zonder gevaar', { hoog: 36 }), 'Lucky Footwork': plus('Dexterity save? Er komt wat bij', '+1d4', 11, 14) },
  Hexblood: { 'Eerie Token': schenk('Een lok haar die doorvertelt', { ding: 'oog', soort: 'geest', roep: 'Psst…' }) },
  Hobgoblin: { 'Fey Gift': schenk('Help als Bonus Action', { ding: 'hand', plus: 'Help', soort: 'fee' }), 'Fortune from the Many': plus('Je vrienden tellen mee', '+3', 11, 14, 'vriend') },
  Kalashtar: { 'Mental Discipline': taai('Resistance tegen Psychic', { soort: 'rood' }), 'Mind Link': praat('Praten zonder woorden', { gedachte: true, a: 'Links!', b: 'Oké!' }), 'Dual Mind': nogeens('Advantage op Wisdom en Charisma', 5, 17), 'Severed from Dreams': droomloos('Dromen slaan jou over') },
  Kenku: { 'Expert Duplication': maak('Precies hetzelfde, twee keer', { dingen: ['rol', 'rol'], soort: 'steen' }), Mimicry: praat('Jij klinkt net als hij', { met: 'vijand', a: 'Halt!', b: 'Kapitein?' }), 'Kenku Recall': skills('Alles wat je zag, weet je nog', ['Sleight of Hand', 'Stealth']) },
  Kobold: { 'Kobold Legacy': kies('Wat gaf je draak je mee?', 'vlam', 'schild', 'een cantrip', 'Defiance'), 'Draconic Cry': aura('Eén kreet: iedereen Advantage', { soort: 'vuur', vrienden: 2, vijanden: 1, ding: 'zwaard', roep: 'YIP!', houding: 'brul' }) },
  Leonin: { 'Hunter’s Instincts': skills('Eén skill van de jager', ['Athletics', 'Perception', 'Survival'], { vink: 1 }), 'Daunting Roar': indruk('Eén brul, en ze rennen', { hoe: 'bang', roep: 'ROAAR!', n: 2 }) },
  Lizardfolk: { 'Hungry Jaws': beet('Bijten als Bonus Action', 'Temporary HP'), Bite: beet('Je kaken zijn je wapen', '1d6', false) },
  Loxodon: { Trunk: slurf('Een slurf als derde hand'), 'Keen Smell': ruik('Je ruikt het van ver'), 'Loxodon Serenity': immuun('Niet Charmed, niet Frightened') },
  Lupin: { 'Feral Pounce': slaan('Slaan én wegduwen', { wapen: 'klauw', doet: 'duw', plus: 'Shove' }), Howl: indruk('Je gehuil maakt ze onzeker', { hoe: 'krimp', roep: 'Aoeoeoe!', soort: 'maan', houding: 'juich' }), 'Werewolf Instincts': skills('Eén skill van de wolf', ['Perception', 'Stealth', 'Survival'], { vink: 1 }) },
  Minotaur: { 'Hammering Horns': ram('Na je slag duw je hem weg', { aanloop: false, plus: '10 feet' }), 'Goring Rush': ram('Dash, en dan vol erop', { doet: 'au', plus: '1d6', roep: 'Snuif!' }), Horns: ram('Je hoorns zijn je wapen', { aanloop: false, doet: 'au', plus: 'Piercing' }), 'Labyrinthine Recall': doolhof('Jij weet altijd waar het noorden is') },
  Owlin: { Flight: vlieg('Vliegen, zo snel als je loopt'), 'Silent Feathers': verstop('Vleugels zonder geluid', { plus: 'Stealth' }) },
  'Shadar-kai': { 'Blessing of the Raven Queen': spring('In schaduw 30 feet verder', { soort: 'schaduw', onzichtbaar: true }) },
  Vedalken: { 'Tireless Precision': plus('Bij je vak komt er 1d4 bij', '+1d4', 12, 15), 'Partially Amphibious': duik('Ademen door je huid', { plus: '1 uur' }), 'Vedalken Dispassion': nogeens('Advantage op mentale saves', 6, 17) },
  'Sea Elf': { 'Child of the Sea': duik('Ademen in zee, en nooit koud', { vis: true, koud: true }), 'Friend of the Sea': duik('Vissen begrijpen wat je zegt', { vis: true, plus: 'Blub?' }) },
  Satyr: { 'Mirthful Leaps': wip('Elke sprong een d8 verder', { plus: '+1d8 feet', soort: 'fee', over: false }), Reveler: feest('Altijd in voor muziek'), Ram: ram('Kop omlaag, en gaan', { doet: 'duw', plus: '1d6' }) },
  Reborn: { 'Strange Endurance': kies('Kies waar jij tegen kunt', 'sneeuw', 'schedel', 'Cold', 'Necrotic'), 'Escaped Death': nogeens('Advantage op Death Saves', 7, 18), 'Knowledge from a Past Life': vroeger('Dat wist je in een vorig leven'), Everlasting: waak('Slapen hoeft niet meer', '4 uur', { staand: true, soort: 'gif' }) },
  Shifter: { 'Bestial Instincts': skills('Eén skill van het beest', ['Acrobatics', 'Athletics', 'Survival'], { vink: 1 }), Shifting: vorm('Wilder, en met Temporary HP', { extra: ['klauwen', 'spieren'], soort: 'natuur', doet: 'krimp' }) },
  'Simic Hybrid': { 'Animal Enhancement': glij('Zweven als een mantarog', 'veren') },
  Tortle: { 'Shell Defense': schelp('In je schild, tot het voorbij is') },
  Triton: { 'Emissary of the Sea': duik('Wat zwemt, verstaat je', { vis: true, plus: 'Blub?' }), 'Guardians of the Depths': taai('Resistance tegen Cold', { soort: 'blauw' }), 'Control Air and Water': vorm('Mist, wind en water', { extra: ['water'], soort: 'zee' }) },
  Verdan: { 'Black Blood Healing': dubbel('Een 1 of 2? Gooi nog eens', { a: 1, b: 7, ding: 'hart' }), Persuasive: indruk('Ze vertrouwen je meteen', { hoe: 'hart', n: 1, houding: 'wijs', soort: 'licht' }), 'Limited Telepathy': praat('Praten in iemands hoofd', { gedachte: true, a: 'Hoor je mij?', b: 'Eh… ja?' }), 'Telepathic Insight': nogeens('Advantage op Wisdom en Charisma', 5, 17), Size: vorm('Opeens schiet je omhoog', { groot: true, extra: ['gloed'], soort: 'natuur' }) },
  Warforged: { Tireless: rap('Honger en dorst ken je niet'), 'Constructed Resilience': immuun('Poison heeft geen vat op je', { boos: true }), 'Integrated Protection': pantser('Je harnas zit aan je vast', '+1 AC', 'plaat') },
  'Yuan-ti': { 'Serpentine Spellcasting': indruk('Een blik, en ze doen het', { hoe: 'suf', soort: 'gif', houding: 'wijs', roep: 'Sssst…' }) },
  Hadozee: { 'Hadozee Dodge': vang('Reaction: het scheelt een stuk', { zelf: true, met: 'ster', plus: '−1d6', half: true }), 'Dexterous Feet': voetwerk('Je voeten zijn ook handen'), Glide: glij('Vallen wordt zweven') },
  Plasmoid: { Amorphous: kier('Jij past overal doorheen'), 'Natural Resilience': taai('Acid en Poison: de helft', { soort: 'geel' }), 'Shape Self': vorm('Armen en benen naar wens', { extra: ['armen'], soort: 'gif' }) },
  'Thri-kreen': { Sleepless: waak('Je slaapt nooit', '8 uur', { staand: true, soort: 'oker' }), 'Chameleon Carapace': verstop('Je pantser neemt elke kleur aan', { blad: true, plus: 'Stealth' }), 'Secondary Arms': vierhandig('Twee extra armen'), 'Thri-kreen Telepathy': praat('Praten met je gedachten', { gedachte: true, a: 'Klik?', b: 'Wat?' }) },
  Autognome: { 'Armored Casing': pantser('Een huid van metaal', 'AC 13 + Dexterity', 'plaat'), 'Built for Success': plus('Net te laag? Een d4 erbij', '+1d4', 12, 15), 'Healing Machine': schenk('Mending maakt je weer heel', { n: 0, zelf: true, ding: 'tandwiel', soort: 'tijd', plus: 'Hit Die' }), 'Mechanical Nature': immuun('Geen Poison, geen ziekte', { boos: true }) },
  'Astral Elf': { 'Astral Fire': schiet('Een cantrip van sterrenlicht', { soort: 'licht', plus: 'Radiant' }), 'Astral Trance': waak('Vier uur trance, en een skill', '4 uur', { zwevend: true, soort: 'goud' }), 'Starlight Step': spring('In sterrenlicht 30 feet verder', { soort: 'licht' }) },
};
/** Bijten, en er zelf van opknappen. */
function beet(tekst, erop, geneest = true) { return T(5, [[A + .4, 'grom'], [A + .6, 'stro'], [A + 1.2, 'glans']], (p) => {
  const b = A + .6, hap = { ...H.stoot2, h: [10, -32], s: [24, -52], k: [37, -61], a: [38, -44], b: [30, -38], v: [24, 0] }; p.grond(); const w = p.pop({ x: 122, q: [[0, H.klaar], [b - .25, H.klaar], [b - .1, H.stoot1], [b, hap], [b + .35, hap], [b + .8, H.juich]], kop: [[0, 'gewoon'], [b - .2, 'o'], [b + .7, 'blij']] }); ander(p, 186, 'au', b, { stil: true }); if (p.t > b - .2 && p.t < b + .6) { const d = p.t < b ? 9 : 2.5, x = 176, y = 62; for (const s of [-1, 1]) p.zet('wapen', Array.from({ length: 9 }, (_, i) => [x - 16 + i * 4, y + s * (d + (i % 2 ? 0 : 7))]), -9); } p.raak(180, 62, b, 1.6);
  if (geneest && p.t > b + .6) { p.gloed(w.x, 88, 30, 46, 'rood', .4, b + .6); leg(p, 'hart', 122, 30, b + .7); } p.zeg(erop, 250, 48, b + .6, Infinity, 130); uitleg(p, tekst, b + 1.1); }); }
/** Rennen, met een hart erbij. */
function beideRen(tekst) { return T(5, [[A, 'brul'], [A + .4, 'stap'], [A + 1.3, 'glans']], (p) => { const b = A + .3, c = b + .9, x = p.nu([[0, 52], [b, 52], [c, 236]]); p.grond(); p.pop({ x, q: (t) => (t < A ? H.klaar : t < b ? H.brul : ren(b, c, H.juich)(t)), kop: [[0, 'boos'], [c, 'blij']] }); if (p.t > b && p.t < c) for (const y of [64, 82, 100]) p.streep(x - 26, y, 34); p.zeg('Raaah!', 64, 34, A, c); p.pijl([52, GROND + 11], [230, GROND + 11], c); leg(p, 'hart', 236, 28, c + .3); p.zeg('+HP', 278, 56, c + .5); uitleg(p, tekst, c + .8); }); }
/** Een kleintje dat een grote raakt. */
function klein(tekst) { return T(5, [[A + .3, 'zwiep'], [A + .55, 'stro'], [A + .7, 'val']], (p) => { const b = A + .55; p.grond(); const w = p.pop({ x: 118, q: [[0, H.klaar], [b - .3, H.klaar], [b - .15, H.zwaai1], [b, H.zwaai2], [b + .5, H.juich]], kop: [[0, 'boos'], [b + .6, 'blij']] }); p.zwaard(w.hand, [[0, 14], [b - .3, 14], [b - .15, -62], [b, 86], [b + .3, 80], [b + .6, 0]], 1, .8, 24); const g = (q) => opMaat(q, 1.3); p.pop({ x: 184, kijk: -1, wie: 'vijand', van: .5, q: [[0, g(H.klaar)], [b, g(H.klaar)], [b + .1, g(H.au)], [b + .6, g(H.moe)]], kop: [[0, 'boos'], [b, 'o']] }); p.raak(170, 92, b, 2); p.zeg('+ Proficiency Bonus', 250, 28, b + .4, Infinity, 130); uitleg(p, tekst, b + 1); }); }
/** Wegglippen en je verstoppen. */
function vluchtig(tekst) { return T(5.2, [[A, 'zwiep'], [A + .3, 'stap'], [A + 1.2, 'adem']], (p) => { const b = A + .2, c = b + .9, x = p.nu([[0, 148], [b, 148], [c, 60]]), weg = p.t > c; p.grond(); p.pop({ x: 204, kijk: -1, wie: 'vijand', van: .5, q: [[0, H.klaar], [b - .1, H.zwaai1], [b + .1, H.zwaai2], [b + .6, H.klaar]], kop: [[0, 'boos'], [b + .5, 'o']] }); p.pop({ x, wie: 'held', kijk: [[0, 1], [b, -1], [c, 1]], soort: weg ? 'dun' : 'inkt', vaag: weg ? .5 : 0, van: weg ? -9 : .25, q: ren(b, c, H.hurk), kop: gezicht(b) }); veeg(p, [[36, GROND], [32, 108], [44, 94], [66, 92], [84, 104], [86, GROND]], 'grijs', .6, .6); p.zeg('Disengage', 146, 34, b, c + .1); p.zeg('Hide', 60, 66, c + .1); p.zeg('?', 204, 44, c + .3); uitleg(p, tekst, c + .6); }); }
/** Op je geur af. */
function ruik(tekst) { return T(5, [[A + .1, 'adem'], [A + .9, 'doel']], (p) => { const b = A + .2; p.slurf = true; p.grond(); const w = p.pop({ x: 74, q: H.sta, kop: [[0, 'dicht'], [b + .9, 'blij']] }), [x, y] = w.hoofd([9, 1]), e = [x + 44, y - 4 + Math.sin(p.t * 7) * 3], l = [[x, y], [x + 16, y + 11], [x + 32, y + 8], e]; p.was(l, 'grijs', .85, .9, { dik: 7 }); for (const d of [-3, 3]) p.zet('inkt', l.map(([a, c]) => [a, c + d]), .9, .2); for (let k = 0; k < 3; k++) p.zet('geel', Array.from({ length: 16 }, (_, i) => [meng(e[0] + 8, 238, i / 15), 62 + k * 15 + Math.sin(i * .8 - p.t * 5 + k) * 5]), b + k * .1, .5); p.muur(210, .5, 24); const v = p.t > b + .8; p.pop({ x: 254, kijk: -1, wie: 'vijand', van: .6, soort: v ? 'inkt' : 'dun', vaag: v ? 0 : .75, q: H.hurk, kop: [[0, 'gewoon'], [b + .9, 'o']] }); p.ring(256, 98, 26, 34, b + .9); p.zeg('Advantage', 132, 30, b + .8); uitleg(p, tekst, b + 1.2); }); }
/** Pakken met je voet. */
function voetwerk(tekst) { return T(5, [[A + .2, 'schuif'], [A + .8, 'glans']], (p) => { const b = A + .3, pak = { ...H.sta, v: [40, -30] }, terug = { ...H.sta, v: [24, -40] }; p.grond(); p.pop({ x: 120, q: [[0, H.sta], [b, H.sta], [b + .4, pak], [b + .6, pak], [b + 1, terug]], kop: gezicht(b + .8) }); p.zet('inkt', [[160, GROND], [162, 106], [206, 106], [208, GROND]], .6, .2); p.was([[162, 106], [206, 106], [208, GROND], [160, GROND]], 'umber', .6, .7); const f = p.nu([[0, [172, 97]], [b + .6, [172, 97]], [b + 1, [154, 86]]]); leg(p, 'sleutel', f[0], f[1], .9); leg(p, 'zwaard', 104, 62, 1); leg(p, 'schild', 94, 92, 1.1); p.zeg('Bonus Action', 240, 60, b + .8); uitleg(p, tekst, b + 1.2); }); }
/** Een feestje. */
function feest(tekst) { return T(5, [[A, 'luit'], [A + .7, 'luit'], [A + 1.3, 'fluit']], (p) => { const b = A + .1, dans = (d) => (t) => (t < A ? H.sta : ritme(H.juich, { ...H.klaar, a: [22, -72], b: [-18, -50] }, 9)(t + d)); p.grond(); p.pop({ x: 104, op: p.t > A ? Math.abs(Math.sin(p.t * 5)) * 7 : 0, q: dans(0), kop: gezicht(b) }); for (const [x, d] of [[196, .4], [252, .8]]) p.pop({ x, kijk: -1, wie: 'vriend', van: .5, q: dans(d), op: p.t > A + .4 ? Math.abs(Math.sin(p.t * 5 + d)) * 5 : 0, kop: gezicht(b + .4) }); for (let i = 0; i < 5; i++) p.noot(60 + i * 46, 32 + Math.sin(p.t * 3 + i * 2) * 5, b + i * .15); leg(p, 'fles', 150, 116, .9); uitleg(p, tekst, b + 1.2); }); }

const ALLE = Object.keys(VOLK), lijstVan = (l, van) => Object.entries(l).map(([naam, s]) => [`${naam}#${van.length > 1 ? 'species' : van[0]}`, { van, ...s }]);
/** Eerst wat van één species of variant is, dan pas wat ze delen: die eigen versie gaat voor. */
export const SPECIES = Object.fromEntries([...Object.entries(ALLES).flatMap(([wie, l]) => lijstVan(l, [wie])), ...lijstVan(DEEL, ALLE)]);
