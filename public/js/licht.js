// De gebaren in het raam van een Paladin: licht vangen, licht geven, en je eed wekken.
// Dit bestand weet niets van een scherm. Het krijgt punten in de eenheden van het raam
// (zie raam.js; het altaar ligt eronder) en zegt hoe ver je bent. Daardoor kan een
// toets ze echt uitvoeren, en doet het tafelscherm precies hetzelfde.
//
// `doe(u)` is hoe een gebaar zichzelf voordoet: waar de vinger is op deel u.

export const ZON = [0, 22], WAPEN = [0, 160], SCHAAL = [0, 151];
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mix = (a, b, t) => a + (b - a) * t, klem = (x) => Math.max(0, Math.min(1, x));
/** De ruiten waar het licht doorheen moet: een voor elke d8, om en om links en rechts. */
export const ruiten = (n) => Array.from({ length: n }, (_, i) => {
  const w = n > 6 ? 24 * 6 / n : 26; return [(i % 2 ? 1 : -1) * w, n === 1 ? 84 : mix(50, 116, i / (n - 1))];
});
/** De kleinste afstand van een punt tot het stukje dat je vinger net aflegde. */
function naast(p, a, b) { const l = hyp(a, b); if (!l) return hyp(p, a); const u = klem(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l); return hyp(p, [mix(a[0], b[0], u), mix(a[1], b[1], u)]); }
const op = (pad, u) => { const w = klem(u) * (pad.length - 1), i = Math.min(pad.length - 2, Math.floor(w)), f = w - i; return [mix(pad[i][0], pad[i + 1][0], f), mix(pad[i][1], pad[i + 1][1], f)]; };

const SOORT = {
  // Pak de zon, trek het licht door elke ruit, en breng het naar je wapen.
  smite: (s, { n = 2 }) => {
    const plek = ruiten(n); s.plek = plek; s.pad = [];
    return { duur: 900 + n * 170, neer: (p) => hyp(p, s.pad.length ? plek[s.pad[s.pad.length - 1]] : ZON) < 24,
      trek(p, was) { plek.forEach((q, i) => { if (!s.pad.includes(i) && naast(q, was, p) < 9.5) s.pad.push(i); }); s.v = s.pad.length / (n + 1); return s.pad.length === n && p[1] > WAPEN[1] - 14 && Math.abs(p[0]) < 34; },
      // Wat je al ving blijft even gloeien: je mag je vinger verzetten.
      rust(dt) { s.los += dt; if (s.los > 1.6 && s.pad.length) { s.pad.pop(); s.los = 1.3; s.v = s.pad.length / (n + 1); } },
      doe: (u) => op([ZON, ...plek, WAPEN], u) };
  },
  // Leg je hand op iemand en houd vast: hoe langer, hoe sneller het stroomt.
  handen: (s, { max = 5, leden = 1, wie = 0, wil = 0, plaats = () => [0, 178] }) => {
    s.n = 0; s.wie = -1; let vol = 0;
    return { duur: 2200, neer(p) { let b = -1; for (let i = 0; i < leden; i++) if (hyp(p, plaats(i)) < 14 && (b < 0 || hyp(p, plaats(i)) < hyp(p, plaats(b)))) b = i; if (b >= 0) { s.wie = b; vol = 0; s.n = 0; s.houd = 0; } return b >= 0; },
      trek: () => false,
      houd(dt, auto) { s.houd += dt; const m = auto && wil ? Math.min(wil, s.max(s.wie)) : s.max(s.wie); vol = Math.min(m, vol + dt * (auto && wil ? wil / 1.5 : 3 + s.houd * s.houd * 7)); s.n = Math.floor(vol + 1e-6); s.v = m ? vol / m : 0; },
      rust: () => {}, bijLos: () => s.n > 0, doe: () => plaats(wie), max };
  },
  // Strijk over de figuur omhoog: hij richt zich op, precies zo ver als jij bent.
  kracht: (s) => { let van = 0; return { duur: 1500, neer(p) { if (Math.abs(p[0]) > 30 || p[1] < 84) return false; van = Math.max(100, p[1]); return true; }, trek(p) { s.v = Math.max(s.v, klem((van - p[1]) / (van - 44))); return s.v >= 1 && Math.abs(p[0]) < 46; }, rust(dt) { s.v = Math.max(0, s.v - dt * 1.1); }, doe: (u) => [Math.sin(u * 6) * 5, mix(114, 40, u)] }; },
  // Alleen kijken.
  aura: (s) => ({ duur: 1200, neer: () => false, trek: () => false, rust: () => {}, doe: () => [0, 80], kijk: true }),
};
export const SOORTEN = Object.keys(SOORT);

/** Een gebaar om te spelen. `s.v` loopt van 0 naar 1, `s.klaar` zegt of het lukte. */
export function maakGebaar(id, opt = {}) {
  const s = { id, v: 0, klaar: false, sinds: 0, vast: false, los: 0, vinger: null }; s.max = typeof opt.max === 'function' ? opt.max : () => opt.max ?? 5;
  const g = SOORT[id](s, opt); let auto = null, vorig = null;
  const af = () => { s.klaar = true; s.v = 1; s.sinds = 0; s.vast = false; };
  const uit = {
    s, duur: g.duur, kijk: !!g.kijk, doe: g.doe,
    neer(p) { if (s.klaar || !g.neer(p)) return false; s.vast = true; s.los = 0; vorig = p; s.vinger = p; if (g.trek(p, p)) af(); return true; },
    trek(p) { if (!s.vast || s.klaar) return; s.vinger = p; if (g.trek(p, vorig)) af(); vorig = p; },
    losser() { if (!s.vast || s.klaar) return; s.vast = false; s.los = 0; if (g.bijLos?.()) af(); },
    tik(dt) {
      if (s.klaar) { s.sinds += dt; return s; }
      if (auto) { auto.t += dt * 1000; const u = auto.t / auto.ms, p = g.doe(u); if (!s.vast) uit.neer(p); else uit.trek(p); if (s.vast) g.houd?.(dt, true); if (u >= 1 && !s.klaar && g.bijLos) uit.losser(); return s; }
      if (s.vast) g.houd?.(dt, false); else g.rust(dt);
      return s;
    },
    speel(ms = g.duur) { auto = { t: 0, ms: g.bijLos ? Math.max(ms, 1700) : ms }; }, get auto() { return !!auto; },
  };
  return uit;
}
