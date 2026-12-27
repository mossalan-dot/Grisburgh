// ════════════════════════════════════════════════════════════════════════════
//  DE GEBAREN VAN DE BRON: wat je met de magie doet, los van hoe het eruitziet
// ════════════════════════════════════════════════════════════════════════════
// Elke Metamagic is één gebaar. Dit bestand weet niets van een scherm: het krijgt
// punten binnen en zegt hoe ver je bent en welke vorm de bol nu heeft. Daardoor kan
// een toets het echt nadoen, en speelt het tafelscherm precies hetzelfde.
//
// De wereld: het midden van de bol is [0, 0], omlaag is plus, en de bol zelf is
// ongeveer een halve eenheid groot. Van boven naar beneden is het beeld 2 hoog.
//
// Een gebaar heeft: `zeg` (wat je moet doen), `neer`/`trek`/`los` (de vinger),
// `tik` (de tijd), `vorm` (hoe de bol erbij hangt), `na` (wat er gebeurt als het
// gelukt is, u loopt van 0 naar 1) en `doe` (het gebaar voorgedaan: waar de vinger
// is op moment u, of null als hij los is).
export const TAU = Math.PI * 2, STRAAL = .5;
export const SOORTEN = ['Fire', 'Lightning', 'Thunder', 'Poison', 'Acid', 'Cold'];
const klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hyp = Math.hypot, zacht = (x) => { x = klem(x); return x * x * (3 - 2 * x); };
const meng = (a, b, f) => a + (b - a) * f;
const raakt = (p, r = .74) => hyp(p[0], p[1]) < r;
/** De plek van schadesoort `i` op de ring. Boven en onder blijven vrij: daar staat tekst. */
const hoekVan = (i) => (i + .5) * TAU / 6;
export const plekVan = (i) => [Math.sin(hoekVan(i)) * .82, -Math.cos(hoekVan(i)) * .82];
const bijHoek = (p) => ((Math.round(Math.atan2(p[0], -p[1]) / (TAU / 6) - .5) % 6) + 6) % 6;
/** Waar je bondgenoten staan bij Careful Spell. */
export const vriend = (i, n) => { const h = -TAU / 4 + (i - (n - 1) / 2) * Math.min(.95, 4.6 / n); return [Math.cos(h) * .62, Math.sin(h) * .62]; };
export const MIS = [-.74, .5], DOEL = [.74, -.42], KRISTAL = [-.72, -.6];
const HART = 1.1;   // zo lang duurt een hartslag bij Extended Spell

/** De bol in rust. `ankers`: waar de druppels bij horen; `rek` trekt hem lang in de richting `hoek`. */
export const RUST = { ankers: [[0, 0]], rek: 0, hoek: 0, tril: 0, gloed: 0, dof: 0, maat: 1, deuk: [], los: null, soort: null };

const BASIS = {
  neer() {}, trek() {}, tik() {}, los(s) { s.vast = false; }, vorm: () => ({}), na: () => ({}), terug: 1.6, duur: 1500,
};
export const GEBAREN = {
  // Aan één kant vastpakken en trekken; de andere helft blijft achter.
  twinned: { zeg: 'Pak de bol beet en trek hem in tweeën',
    neer(s, p) { if (raakt(p)) { s.vast = true; s.van = p; } },
    trek(s, p) { s.d = [p[0] - s.van[0], p[1] - s.van[1]]; s.v = klem(hyp(...s.d) / .85); if (s.v >= 1) s.klaar = true; },
    vorm(s) { const l = hyp(...(s.d || [1, 0])) || 1, x = (s.d?.[0] ?? 1) / l, y = (s.d?.[1] ?? 0) / l, k = s.v * .36; return { ankers: [[-x * k, -y * k], [x * k, y * k]], maat: 1 - s.v * .1, gloed: s.v * .3 }; },
    na(s, u) { const l = hyp(...s.d) || 1, x = s.d[0] / l, y = s.d[1] / l, k = .36 + zacht(u) * .3; return { ankers: [[-x * k, -y * k], [x * k, y * k]], maat: .9 + Math.sin(u * 9) * .03, gloed: .5 }; },
    doe: (u) => [.12 + zacht(u) * .92, -.04 - u * .1] },
  // Een katapult: naar achteren trekken en loslaten.
  distant: { zeg: 'Trek hem naar achteren en laat los',
    neer(s, p) { if (raakt(p)) { s.vast = true; s.van = p; } },
    trek(s, p) { s.d = [p[0] - s.van[0], p[1] - s.van[1]]; s.v = klem(hyp(...s.d) / .6); },
    los(s) { s.vast = false; if (s.v >= .95) s.klaar = true; },
    vorm(s) { const h = Math.atan2(s.d?.[1] ?? 0, s.d?.[0] ?? -1); return { ankers: [[Math.cos(h) * s.v * .42, Math.sin(h) * s.v * .42]], rek: s.v * .75, hoek: h, tril: s.v > .95 ? .3 : 0, gloed: s.v * .25 }; },
    na(s, u) { const h = Math.atan2(s.d[1], s.d[0]), k = .42 - zacht(u * 1.5) * 3.4; return { ankers: [[Math.cos(h) * k, Math.sin(h) * k]], rek: 1.3, hoek: h, gloed: .8 }; },
    doe: (u) => (u > .9 ? null : [.1 - zacht(u / .8) * .68, .02 + zacht(u / .8) * .16]) },
  quickened: { zeg: 'Tik snel achter elkaar op de bol', terug: .3,
    neer(s, p) { if (raakt(p, .85)) { s.v = klem(s.v + .19); s.tel = (s.tel || 0) + 1; if (s.v >= 1) s.klaar = true; } },
    vorm: (s) => ({ tril: s.v * 1.1, gloed: s.v * .5, maat: 1 - s.v * .14 }),
    na(s, u) { const k = u < .18 ? 0 : (u - .18) / .82; return { maat: 1.05 - k * .5, rek: k * 1.8, hoek: 0, ankers: [[k * 3.2, 0]], gloed: 1, tril: .4 }; },
    doe: (u) => ((u * 8.5) % 1 < .5 ? [.08 * Math.cos(Math.floor(u * 8.5)), .06] : null) },
  heightened: { zeg: 'Houd de bol ingedrukt tot hij bijna barst', duur: 1900,
    neer(s, p) { if (raakt(p)) s.vast = true; }, trek(s, p) { if (!raakt(p, 1)) s.vast = false; },
    tik(s, dt) { if (s.vast) { s.v = klem(s.v + dt / 1.5); if (s.v >= 1) s.klaar = true; } },
    vorm: (s) => ({ maat: 1 - s.v * .34, gloed: s.v * .9, tril: s.v * s.v * .8 }),
    na: (s, u) => ({ maat: .66 + zacht(u * 4) * 1.05 - zacht((u - .3) / .7) * .5, gloed: 1.5 - u * 1.2 }),
    doe: () => [.03, .02] },
  // Heel rustig naar beneden strijken. Te snel, en hij schrikt op.
  subtle: { zeg: 'Strijk er heel rustig overheen, van boven naar beneden', duur: 2100, traag: 2.2,
    neer(s, p) { s.vast = true; s.vorig = p; },
    trek(s, p, dt) { const dy = p[1] - s.vorig[1], snel = hyp(p[0] - s.vorig[0], dy) / Math.max(dt, .004); s.vorig = p; s.snel = meng(s.snel || 0, snel, .3);
      if (s.snel > this.traag) { s.v = klem(s.v - .06); s.schrik = 1; } else if (dy > 0) s.v = klem(s.v + dy / 1.05); if (s.v >= 1) s.klaar = true; },
    los(s) { s.vast = false; s.snel = 0; }, tik(s, dt) { s.schrik = klem((s.schrik || 0) - dt * 2); },
    vorm: (s) => ({ dof: s.v * .8, maat: 1 - s.v * .16, tril: (s.schrik || 0) * .9, gloed: (s.schrik || 0) * .6 }),
    na: (s, u) => ({ dof: .8 + zacht(u) * .16, maat: .84 }),
    doe: (u) => [-.02 + Math.sin(u * 5) * .05, -.62 + u * 1.32] },
  // De bol neemt de kleur aan van de schadesoort waar je vinger heen wijst.
  transmuted: { zeg: 'Draai hem naar een andere schadesoort en laat los',
    neer(s, p) { s.vast = true; this.trek(s, p); },
    trek(s, p) { if (hyp(p[0], p[1]) < .22) return; s.kies = bijHoek(p); s.v = SOORTEN[s.kies] === s.was ? 0 : 1; s.wijs = Math.atan2(p[1], p[0]); },
    los(s) { s.vast = false; if (s.v >= 1) s.klaar = true; },
    vorm: (s) => ({ soort: s.kies != null ? SOORTEN[s.kies] : null, rek: s.vast ? .16 : 0, hoek: s.wijs || 0, gloed: s.v * .25 }),
    na: (s, u) => ({ soort: SOORTEN[s.kies], maat: 1 + Math.sin(zacht(u) * Math.PI) * .32, gloed: (1 - u) * 1.1, tril: (1 - u) * .3 }),
    // Begin waar hij nu is en draai twee plekken door.
    doe: (u, s) => { if (u > .92) return null; const w = SOORTEN.indexOf(s?.was), naar = SOORTEN.indexOf(s?.wil), van = w < 0 ? 5 : w, tot = naar < 0 ? van + 2 : naar + (naar <= van ? 6 : 0), h = hoekVan(meng(van, tot, zacht(u / .85))); return [Math.sin(h) * .72, -Math.cos(h) * .72]; } },
  // Wijs je vrienden aan: waar je tikt laat de bol een opening.
  careful: { zeg: 'Tik elk lichtje aan: daar laat de magie een opening', terug: 0,
    begin(s) { s.punten = Array.from({ length: s.n }, (_, i) => vriend(i, s.n)); s.vrij = []; },
    neer(s, p) { s.vast = true; this.trek(s, p); },
    trek(s, p) { s.punten.forEach((q, i) => { if (!s.vrij.includes(i) && hyp(p[0] - q[0], p[1] - q[1]) < .2) s.vrij.push(i); }); s.v = s.vrij.length / s.n; if (s.v >= 1) s.klaar = true; },
    vorm: (s) => ({ deuk: s.vrij.map(i => s.punten[i]), gloed: s.v * .2 }),
    na: (s, u) => ({ deuk: s.punten, maat: 1 + zacht(u) * .55, gloed: .5 - u * .3 }),
    doe: (u, s) => { const n = s?.n || 3, k = klem(u * 1.06) * (n - 1), i = Math.floor(k), a = vriend(i, n), b = vriend(Math.min(n - 1, i + 1), n), f = zacht(k - i); return [meng(a[0], b[0], f), meng(a[1], b[1], f)]; } },
  // Husselen, zoals je dobbelstenen schudt.
  empowered: { zeg: 'Schud hem heen en weer', terug: .7,
    neer(s, p) { if (raakt(p)) { s.vast = true; s.keer = p[0]; s.kant = 0; s.p = p; } },
    trek(s, p) { s.p = p; const d = p[0] - s.keer; if (s.kant ? d * s.kant > 0 : Math.abs(d) > .1) { s.kant = s.kant || Math.sign(d); s.keer = s.kant > 0 ? Math.max(s.keer, p[0]) : Math.min(s.keer, p[0]); } else if (s.kant && Math.abs(d) > .16) { s.kant = -s.kant; s.keer = p[0]; s.v = klem(s.v + .2); if (s.v >= 1) s.klaar = true; } },
    vorm: (s) => ({ ankers: [s.vast ? [klem(s.p[0], -.45, .45), klem(s.p[1], -.2, .2)] : [0, 0]], tril: s.v * .7, gloed: s.v * .6, maat: 1 + s.v * .08 }),
    na: (s, u) => ({ maat: 1.08 + Math.sin(zacht(u * 1.6) * Math.PI) * .4, gloed: 1.2 * (1 - u) + .2, tril: (1 - u) * .7 }),
    doe: (u) => [Math.sin(u * TAU * 3.4) * .38, Math.cos(u * 11) * .05] },
  // De spreuk heeft een hartslag. Tik op het hoogste punt en hij blijft langer.
  extended: { zeg: 'Tik drie keer als de bol op zijn grootst is', terug: 0, duur: 3000,
    tik(s, dt) { s.t = (s.t || 0) + dt; s.fase = (s.t % HART) / HART; s.flits = klem((s.flits || 0) - dt * 2.2); s.mis = klem((s.mis || 0) - dt * 2.2); },
    neer(s, p) { if (!raakt(p, .95)) return; const f = s.fase || 0, af = Math.abs(f - .5), slag = Math.floor(s.t / HART); if (af > .23) { s.v = klem(s.v - 1 / 3); s.mis = 1; } else if (s.laatst !== slag) { s.laatst = slag; s.v = Math.min(1, s.v + 1 / 3 + .001); s.flits = 1; if (s.v >= 1) s.klaar = true; } },
    vorm: (s) => ({ maat: .86 + (.5 - .5 * Math.cos((s.fase || 0) * TAU)) * .34 + s.v * .06, gloed: (s.flits || 0) * .9, tril: (s.mis || 0) * .7 }),
    na: (s, u) => ({ maat: 1.1 + Math.sin(u * TAU) * .12, gloed: .4 }),
    doe: (u) => { const t = u * 3; return [.5, 1.5, 2.5].some(m => t >= m * HART - .03 && t < m * HART + .16) ? [0, .03] : null; } },
  // Eén druppel schoot mis. Pak hem en breng hem alsnog naar het doel.
  seeking: { zeg: 'Pak de druppel die miste en breng hem naar het doel',
    begin(s) { s.p = MIS; }, neer(s, p) { if (hyp(p[0] - s.p[0], p[1] - s.p[1]) < .3) s.vast = true; },
    trek(s, p) { s.p = p; s.v = klem(1 - (hyp(p[0] - DOEL[0], p[1] - DOEL[1]) - .16) / 1.55); if (hyp(p[0] - DOEL[0], p[1] - DOEL[1]) < .17) { s.v = 1; s.klaar = true; } },
    tik(s, dt) { if (!s.vast && !s.klaar) s.p = [meng(s.p[0], MIS[0], klem(dt * 4)), meng(s.p[1], MIS[1], klem(dt * 4))]; },
    vorm: (s) => ({ los: s.p, gloed: s.v * .2, maat: .9 }),
    na: (s, u) => ({ los: DOEL, maat: .9, ankers: [[DOEL[0] * zacht(u * 1.8), DOEL[1] * zacht(u * 1.8)]], gloed: u > .4 ? 1.3 * (1 - u) : .3 }),
    doe: (u) => { const f = zacht(u * 1.05); return [meng(MIS[0], DOEL[0], f), meng(MIS[1], DOEL[1], f) + Math.sin(f * Math.PI) * .3]; } },
  // Font of Magic: een spell slot de bol in slepen.
  smelten: { zeg: 'Sleep het spell slot in de bol',
    begin(s) { s.p = KRISTAL; }, neer(s, p) { if (hyp(p[0] - s.p[0], p[1] - s.p[1]) < .3) s.vast = true; },
    trek(s, p) { s.p = p; s.v = klem(1 - (hyp(p[0], p[1]) - .3) / .64); if (hyp(p[0], p[1]) < .34) { s.v = 1; s.klaar = true; } },
    tik(s, dt) { if (!s.vast && !s.klaar) s.p = [meng(s.p[0], KRISTAL[0], klem(dt * 4)), meng(s.p[1], KRISTAL[1], klem(dt * 4))]; },
    vorm: (s) => ({ rek: s.v * .2, hoek: Math.atan2(s.p[1], s.p[0]), gloed: s.v * .2 }),
    na: (s, u) => ({ maat: 1 + Math.sin(zacht(u * 1.3) * Math.PI) * .3, gloed: 1.2 * (1 - u) }),
    doe: (u) => { const f = zacht(u); return [KRISTAL[0] * (1 - f), KRISTAL[1] * (1 - f)]; } },
  // En andersom: punten samenknijpen tot er een slot stolt.
  maken: { zeg: 'Begin buiten de bol en knijp de punten samen naar het midden',
    neer(s, p) { const r = hyp(p[0], p[1]); if (r > .5) { s.vast = true; s.r0 = r; } },
    trek(s, p) { s.v = klem((s.r0 - hyp(p[0], p[1])) / (s.r0 - .14)); if (s.v >= 1) s.klaar = true; },
    vorm: (s) => ({ maat: 1 - s.v * .42, gloed: s.v * .7 }),
    na: (s, u) => ({ maat: .58 + zacht((u - .5) * 2) * .42, gloed: 1.4 * (1 - u) }),
    doe: (u) => [.84 * (1 - zacht(u) * .92), -.3 * (1 - zacht(u) * .92)] },
  // Wild Magic: je hoeft er alleen maar in te prikken.
  surge: { zeg: 'Prik in de bol, en kijk wat ervan komt', terug: .25, duur: 1300,
    neer(s, p) { if (raakt(p, .85)) { s.v = klem(s.v + .34); if (s.v >= 1) s.klaar = true; } },
    vorm: (s) => ({ tril: .35 + s.v * 1.6, gloed: s.v * .8, maat: 1 + s.v * .12 }),
    na: (s, u) => ({ maat: 1.12 + Math.sin(zacht(u * 1.2) * Math.PI) * .9, tril: 2 * (1 - u), gloed: 1.8 * (1 - u) }),
    doe: (u) => ((u * 3.4) % 1 < .5 ? [.05, .04] : null) },
};
for (const g of Object.values(GEBAREN)) for (const [k, v] of Object.entries(BASIS)) if (!(k in g)) g[k] = v;

/** Een gebaar in uitvoering. `opt`: `n` bondgenoten, `was` schadesoort nu, `wil` waar het voordoen heen draait. */
export function maakGebaar(id, opt = {}) {
  const g = GEBAREN[id], s = { v: 0, vast: false, klaar: false, sinds: 0, n: klem(opt.n || 3, 1, 5), was: opt.was || '', wil: opt.wil || '' };
  g.begin?.(s); let auto = null;
  const uit = {
    id, s, zeg: g.zeg,
    neer(p) { if (!s.klaar) g.neer(s, p); }, trek(p, dt = .016) { if (!s.klaar && s.vast) g.trek(s, p, dt); }, los() { if (!s.klaar) g.los(s); },
    get bezig() { return s.vast || !!auto || s.klaar; }, get auto() { return !!auto; },
    /** Laat het gebaar zichzelf doen, in `ms` milliseconden. */
    speel(ms = g.duur) { Object.assign(s, { v: 0, vast: false, d: undefined, t: 0, laatst: undefined, tel: 0 }); g.begin?.(s); auto = { u: 0, ms, neer: false }; },
    vinger() { return auto ? g.doe(Math.min(1, auto.u), s) : null; },
    /** De tijd loopt. Geeft de vorm van de bol terug. */
    tik(dt) {
      if (s.klaar) { s.sinds += dt; return { ...RUST, ...g.na(s, klem(s.sinds / 1.25)) }; }
      if (auto) {
        // In kleine stapjes, zodat een haperend scherm het gebaar niet overslaat.
        for (let rest = dt; rest > 0 && !s.klaar; rest -= .016) {
          const h = Math.min(.016, rest), snelheid = g.duur / auto.ms; auto.u += h * 1000 / auto.ms; g.tik(s, h * snelheid);
          const p = g.doe(Math.min(1, auto.u), s);
          if (p && !auto.neer) { g.neer(s, p); auto.neer = true; } else if (p) { if (s.vast) g.trek(s, p, h * snelheid); } else if (auto.neer) { g.los(s); auto.neer = false; }
          if (auto.u > 1.2) { s.d = s.d || [1, 0]; s.klaar = true; }   // vangnet: een kracht mag nooit blijven hangen
        }
      } else { g.tik(s, dt); if (!s.vast && g.terug) s.v = klem(s.v - dt * g.terug); }
      return { ...RUST, ...g.vorm(s) };
    },
  };
  return uit;
}
