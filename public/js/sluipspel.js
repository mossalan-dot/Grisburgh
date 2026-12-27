// Het schaduwpad, maar dan alleen de regels: het doolhof, de wacht en wat hij
// ziet. Hier staat geen scherm in, zodat een toets het spel kan spelen.
//
// Een vakje is 1 breed en een muur DIK; samen is dat een stap van P. Een plek
// is altijd [x, y] in die maat, dus het tekenen hoeft alleen te schalen.

export const DIK = .3, P = 1 + DIK, HALF = .68, VER = 4.1;
export const midden = (c) => DIK + c * P + .5;
export const vak = (x) => Math.floor((x - DIK / 2) / P);

/** Toeval dat je kunt herhalen: hetzelfde zaad geeft hetzelfde doolhof. */
export function toeval(zaad) {
  let a = zaad >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const NAAST = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * Een doolhof met lussen. Een echt doolhof heeft één weg, en dan is er van
 * achteren nooit een weg naar binnen: daarom gaan de meeste doodlopende gangen
 * weer open, en komen er een paar kamers bij.
 */
export function maakDoolhof(zaad, kol, rij) {
  const r = toeval(zaad), n = kol * rij, op = new Set();
  const i = (x, y) => y * kol + x, in_ = (x, y) => x >= 0 && y >= 0 && x < kol && y < rij, sl = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const buren = (a) => { const x = a % kol, y = (a / kol) | 0; return NAAST.filter(([dx, dy]) => in_(x + dx, y + dy)).map(([dx, dy]) => i(x + dx, y + dy)); };
  const zag = new Set([0]), stapel = [0];
  while (stapel.length) { const a = stapel.at(-1), v = buren(a).filter(b => !zag.has(b)); if (!v.length) { stapel.pop(); continue; } const b = v[(r() * v.length) | 0]; op.add(sl(a, b)); zag.add(b); stapel.push(b); }
  const wegen = (a) => buren(a).filter(b => op.has(sl(a, b)));
  for (let a = 0; a < n; a++) if (wegen(a).length === 1 && r() < .85) { const v = buren(a).filter(b => !op.has(sl(a, b))); if (v.length) op.add(sl(a, v[(r() * v.length) | 0])); }
  const kamers = [];
  for (let k = 0; k < 60 && kamers.length < Math.round(n / 22); k++) {
    const x = (r() * (kol - 1)) | 0, y = (r() * (rij - 1)) | 0; if (kamers.some(([a, b]) => Math.abs(a - x) < 3 && Math.abs(b - y) < 3)) continue;
    kamers.push([x, y]); [[i(x, y), i(x + 1, y)], [i(x, y + 1), i(x + 1, y + 1)], [i(x, y), i(x, y + 1)], [i(x + 1, y), i(x + 1, y + 1)]].forEach(([a, b]) => op.add(sl(a, b)));
  }
  const open = (a, b) => op.has(sl(a, b));
  // Een muur tussen twee vakjes. Buiten het bord is altijd muur.
  const dicht = (x1, y1, x2, y2) => !in_(x1, y1) || !in_(x2, y2) || !open(i(x1, y1), i(x2, y2));
  const paal = (x, y) => dicht(x - 1, y - 1, x, y - 1) || dicht(x - 1, y, x, y) || dicht(x - 1, y - 1, x - 1, y) || dicht(x, y - 1, x, y);
  /** Staat hier steen? Voor het kijken en het licht. */
  const muur = (px, py) => {
    const x = Math.floor(px / P), y = Math.floor(py / P), l = px - x * P < DIK, b = py - y * P < DIK;
    return l && b ? paal(x, y) : l ? dicht(x - 1, y, x, y) : b ? dicht(x, y - 1, x, y) : false;
  };
  const pad = (van, naar, mijd = null) => {
    if (van === naar) return [van]; const uit = { [van]: van }, rijtje = [van];
    for (const a of rijtje) for (const b of wegen(a)) if (!(b in uit) && !(mijd?.(b) && b !== naar)) { uit[b] = a; if (b === naar) { const p = [b]; while (p[0] !== van) p.unshift(uit[p[0]]); return p; } rijtje.push(b); }
    return null;
  };
  return { kol, rij, n, i, xy: (a) => [a % kol, (a / kol) | 0], plek: (a) => [midden(a % kol), midden((a / kol) | 0)], wegen, open, dicht, paal, muur, pad, kamers, breed: DIK + kol * P, hoog: DIK + rij * P };
}

/** Hoe ver je vanaf hier in die richting kijkt voordat er steen is. */
export function straal(d, x, y, hoek, ver) {
  const c = Math.cos(hoek), s = Math.sin(hoek); let a = 0;
  // Eerst grof, en vlak voor de muur nog een paar keer halveren: anders krijgt het licht kartels.
  while (a < ver) { a += .05; if (d.muur(x + c * a, y + s * a)) { let k = .025; for (let i = 0; i < 4; i++, k /= 2) a += d.muur(x + c * a, y + s * a) ? -k : k; return a; } }
  return ver;
}
export const ziet = (d, a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return straal(d, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), l) >= l - .06; };
export const verschil = (a, b) => { let v = (b - a) % (2 * Math.PI); if (v > Math.PI) v -= 2 * Math.PI; if (v < -Math.PI) v += 2 * Math.PI; return v; };

const LOOP = 2.5, WACHT = 1.02, DRAAI = 3.1;

/** Eén poging. `stap(dt)` schuift de tijd op en geeft terug wat er gebeurde. */
export function maakSpel(zaad, kol, rij) {
  const d = maakDoolhof(zaad, kol, rij), r = toeval(zaad ^ 0x5bd1e995), hoeken = [d.i(0, 0), d.i(kol - 1, 0), d.i(0, rij - 1), d.i(kol - 1, rij - 1)];
  const begin = hoeken[(r() * 4) | 0], ver = (a) => d.pad(begin, a).length;
  const alle = Array.from({ length: d.n }, (_, a) => a), verst = [...alle].sort((a, b) => ver(b) - ver(a));
  // Schuilplekken: liefst waar gangen samenkomen, nooit vlak bij elkaar.
  const schuil = []; for (const a of [...alle].sort((x, y) => (d.wegen(y).length - d.wegen(x).length) || (r() - .5))) { if (schuil.length >= Math.round(d.n / 13)) break; if (a !== begin && schuil.every(b => d.pad(a, b).length > 4)) schuil.push(a); }
  const S = { d, begin, schuil: new Set(schuil), ik: null, wacht: null, pad: [], alarm: 0, tijd: 0, klaar: false, ziet: false, hoor: 0 };
  const start = verst[(r() * Math.ceil(d.n / 6)) | 0];
  function opnieuw() {
    const [x, y] = d.plek(begin), [wx, wy] = d.plek(start), w0 = d.wegen(start)[0], [nx, ny] = d.plek(w0);
    Object.assign(S, { ik: { x, y, hoek: Math.atan2(rij / 2 - y, kol / 2 - x), loopt: false }, wacht: { x: wx, y: wy, hoek: Math.atan2(ny - wy, nx - wx), basis: Math.atan2(ny - wy, nx - wx), pad: [], rust: 1.2, kijk: 0, cel: start }, pad: [], alarm: 0, klaar: false, ziet: false });
  }
  const cel = (o) => d.i(Math.max(0, Math.min(kol - 1, vak(o.x))), Math.max(0, Math.min(rij - 1, vak(o.y))));
  /** Loop naar dit vakje. Sta je tussen twee vakjes in, dan eerst terug naar het midden, tenzij je er langs komt. */
  function naar(doel) {
    if (doel < 0 || doel >= d.n) return; const hier = cel(S.ik), p = d.pad(hier, doel), [mx, my] = d.plek(hier); if (!p) return;
    if (p.length > 1) { const [vx, vy] = d.plek(p[1]), langs = (vx - mx) * (S.ik.x - mx) + (vy - my) * (S.ik.y - my) >= 0 && (Math.abs(S.ik.x - mx) < .01 || Math.abs(vx - mx) > .1) && (Math.abs(S.ik.y - my) < .01 || Math.abs(vy - my) > .1); if (langs) p.shift(); }
    S.pad = p;
  }
  const loop = (o, pad, af) => { while (af > 0 && pad.length) { const [x, y] = d.plek(pad[0]), dx = x - o.x, dy = y - o.y, l = Math.hypot(dx, dy); if (l > .02) o.gaat = Math.atan2(dy, dx); if (l <= af) { o.x = x; o.y = y; pad.shift(); af -= l; } else { o.x += dx / l * af; o.y += dy / l * af; af = 0; } } };
  const draai = (o, naarHoek, snel, dt) => { const v = verschil(o.hoek, naarHoek); o.hoek += Math.sign(v) * Math.min(Math.abs(v), snel * dt); return Math.abs(v); };
  const verstopt = () => { const a = cel(S.ik), [x, y] = d.plek(a); return S.schuil.has(a) && Math.hypot(S.ik.x - x, S.ik.y - y) < .22; };
  const inZicht = () => { const w = S.wacht, l = Math.hypot(S.ik.x - w.x, S.ik.y - w.y); return l < VER && Math.abs(verschil(w.hoek, Math.atan2(S.ik.y - w.y, S.ik.x - w.x))) < HALF && ziet(d, [w.x, w.y], [S.ik.x, S.ik.y]) ? l : 0; };
  function stap(dt) {
    if (S.klaar) return null; S.tijd += dt; const { ik, wacht: w } = S; let uit = null;
    ik.loopt = S.pad.length > 0; loop(ik, S.pad, LOOP * dt); if (ik.loopt && ik.gaat != null) draai(ik, ik.gaat, 14, dt);
    // De wacht loopt van plek naar plek, en kijkt daar om zich heen. Merkt hij iets, dan staat hij stil en draait zich om.
    if (S.alarm > .12) { if (S.ziet) draai(w, Math.atan2(ik.y - w.y, ik.x - w.x), 2.2, dt); }
    else if (w.rust > 0) { w.rust -= dt; w.kijk += dt; draai(w, w.basis + Math.sin(w.kijk * 1.9) * 1.05, 1.5, dt); }
    else if (w.pad.length) { const [x, y] = d.plek(w.pad[0]), h = Math.atan2(y - w.y, x - w.x); if (draai(w, h, DRAAI, dt) < .5) { const was = Math.floor(S.hoor); loop(w, w.pad, WACHT * dt); S.hoor += dt * 2.1; if (Math.floor(S.hoor) !== was) uit = 'stap'; } if (!w.pad.length) { w.rust = 1 + r() * 1.3; w.kijk = 0; w.basis = w.hoek; } }
    else { const hier = cel(w), kan = alle.filter(a => { const l = d.pad(hier, a).length; return l > 3 && l < 10; }), k = kan.length ? kan : alle.filter(a => a !== hier); w.pad = d.pad(hier, k[(r() * k.length) | 0]).slice(1); }
    const l = verstopt() ? 0 : inZicht(), was = S.alarm; S.ziet = l > 0;
    S.alarm = l ? Math.min(1, S.alarm + dt / (.22 + .13 * l)) : Math.max(0, S.alarm - dt * .55);
    if (S.alarm >= 1) { S.klaar = true; return 'gezien'; }
    if (!S.ziet && Math.hypot(ik.x - w.x, ik.y - w.y) < .74 && ziet(d, [ik.x, ik.y], [w.x, w.y])) { S.klaar = true; return 'raak'; }
    if (was < .12 && S.alarm >= .12) uit = 'merkt';
    return uit;
  }
  opnieuw();
  return Object.assign(S, { stap, naar, opnieuw, cel, verstopt });
}
