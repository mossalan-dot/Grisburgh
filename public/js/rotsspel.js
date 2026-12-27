// De regels van de rotswand: scherven, scheuren en woede. Weet niets van een scherm;
// rots.js tekent het, en een toets kan er echt op los slaan.
//
// Maten: de wand is 1 hoog, `x` loopt van -1.05 tot 1.05 met 0 in het midden. Een muur
// breekt nooit in vierkantjes, dus de scherven zijn een Voronoi-verdeling: strooi punten,
// en elk plekje hoort bij het punt dat het dichtstbij ligt.
const klem = (x, a, b) => Math.max(a, Math.min(b, x));
/** Een vaste reeks toeval: dezelfde `zaad` geeft dezelfde wand, ook op het tafelscherm. */
export function reeks(zaad) { let z = 7; for (const k of String(zaad)) z = (z * 31 + k.charCodeAt(0)) % 4294967296; return () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; }; }

const GAT = { wand: [0, .5, .37, .43], blok: [0, .53, .25, .29] };   // midden en halve maten van wat eruit kan
export const binnen = (soort, x, y, ruim = 1) => { const [mx, my, a, b] = GAT[soort]; return ((x - mx) / a) ** 2 + ((y - my) / b) ** 2 <= ruim; };

// Een rand tussen twee scherven is hobbelig, en van beide kanten precies hetzelfde.
function hobbel(p, q) {
  const om = p[0] > q[0] || (p[0] === q[0] && p[1] > q[1]), [a, b] = om ? [q, p] : [p, q], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02) return [];
  const w = reeks(`${a[0].toFixed(3)},${a[1].toFixed(3)}`), uit = [.3, .65].map(f => { const u = (w() - .5) * l * .22; return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / l * u, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / l * u]; });
  return om ? uit.reverse() : uit;
}
/** De scherven: `pad` is de omtrek, `randen` de stukken ervan met de buur aan de andere kant. */
export function scherven(soort, zaad) {
  const w = reeks(`${soort}${zaad}`), blok = soort === 'blok', [mx, my, ga, gb] = GAT[soort], maat = blok ? .105 : .135, x0 = blok ? mx - ga : -1.05, x1 = -x0, y0 = blok ? my - gb : 0, y1 = blok ? my + gb : 1, punten = [];
  for (let y = y0 + maat / 2; y < y1 + maat / 2; y += maat) for (let x = x0 + maat / 2; x < x1 + maat / 2; x += maat) punten.push([x + (w() - .5) * maat * .85, y + (w() - .5) * maat * .85]);
  // De omtrek waar alles in past: de hele wand, of een ruw gehouwen steen.
  const om = blok ? Array.from({ length: 11 }, (_, i) => { const h = i / 11 * Math.PI * 2, f = .88 + w() * .14; return [mx + Math.cos(h) * ga * f, my + Math.sin(h) * gb * f]; }) : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return punten.map((p, i) => {
    let vorm = om.map((q, k) => ({ q, buur: -1, k }));
    punten.forEach((o, j) => {
      if (j === i || Math.hypot(o[0] - p[0], o[1] - p[1]) > maat * 3.4) return;
      const nx = o[0] - p[0], ny = o[1] - p[1], d = (o[0] ** 2 + o[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2, zij = (q) => q[0] * nx + q[1] * ny - d, uit = [];
      vorm.forEach((a, k) => { const b = vorm[(k + 1) % vorm.length], u = zij(a.q), v = zij(b.q), snij = () => { const f = u / (u - v); return [a.q[0] + (b.q[0] - a.q[0]) * f, a.q[1] + (b.q[1] - a.q[1]) * f]; }; if (u <= 0) { uit.push(a); if (v > 0) uit.push({ q: snij(), buur: j }); } else if (v <= 0) uit.push({ q: snij(), buur: a.buur }); });
      vorm = uit;
    });
    if (vorm.length < 3) return null;
    const randen = vorm.map((a, k) => { const b = vorm[(k + 1) % vorm.length]; return { buur: a.buur, lijn: [a.q, ...hobbel(a.q, b.q), b.q] }; }), x = vorm.reduce((n, a) => n + a.q[0], 0) / vorm.length, y = vorm.reduce((n, a) => n + a.q[1], 0) / vorm.length;
    return { i, x, y, randen, pad: randen.flatMap(e => e.lijn.slice(0, -1)), kern: blok || binnen('wand', x, y), heel: 1, weg: false };
  }).filter(Boolean);
}

export const OPLADEN = .85, MOE = 1.7, GENOEG = .74;
/**
 * `wand` sla je stuk om in Rage te gaan, hoe woester hoe sneller. Op een `blok` haal je
 * uit: vasthouden, en loslaten op het hoogste punt. `open` is een wand die al weg is.
 */
export function maakRots(soort = 'wand', zaad = 1) {
  const blok = soort === 'blok', cellen = scherven(blok ? 'blok' : 'wand', zaad), w = reeks(`slag${zaad}`), kern = cellen.filter(c => c.kern);
  if (soort === 'open') for (const c of kern) { c.weg = true; c.heel = 0; }
  const K = { soort, cellen, woede: 0, haal: 0, vast: 0, zwak: null, klaar: soort === 'open', auto: false, tijd: 0, geslagen: 0, volgende: 0, versie: 0 };
  K.voortgang = () => 1 - kern.reduce((n, c) => n + Math.max(0, c.heel), 0) / kern.length;
  const dichtst = (x, y) => kern.filter(c => !c.weg).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const vlucht = () => { const l = kern.filter(c => !c.weg && c.heel < .95), c = (l.length ? l : kern.filter(q => !q.weg))[Math.floor(w() * (l.length || 1))]; K.zwak = c ? { x: c.x, y: c.y, tot: K.tijd + 1.5 } : null; };
  /** Een klap op (x, y). Geeft terug welke scherven vielen, of het raak was, en of hij doorbreekt. */
  K.sla = (x, y, kracht = null) => {
    if (K.klaar) return { vallen: [], raak: false, door: false }; K.geslagen++;
    const raak = !!K.zwak && Math.hypot(K.zwak.x - x, K.zwak.y - y) < .1, k = (kracht ?? .62 + K.woede * .85) * (raak ? 1.6 : 1), c = dichtst(x, y), ver = Math.hypot(c.x - x, c.y - y); K.woede = Math.min(1, K.woede + (raak ? .34 : .2));
    // Mis je de tekening, dan loopt de scheur er toch naartoe.
    const [hx, hy] = ver > .16 ? [c.x, c.y] : [x, y];
    for (const q of cellen) { if (q.weg) continue; const d = Math.min(Math.hypot(q.x - hx, q.y - hy), Math.hypot(q.x - x, q.y - y) * 1.3), n = k * Math.max(0, 1 - d / (blok ? .34 : .3)) ** 1.25; q.heel = q.kern ? q.heel - n : Math.max(.4, q.heel - n * .5); }
    let vallen = kern.filter(q => !q.weg && q.heel <= 0); for (const q of vallen) q.weg = true;
    const door = blok ? K.voortgang() > .55 || (kracht ?? 0) >= GENOEG * 1.7 : kern.filter(q => q.weg).length >= kern.length * .5;
    if (door) { const rest = kern.filter(q => !q.weg); for (const q of rest) { q.weg = true; q.heel = 0; } vallen = vallen.concat(rest); K.klaar = true; K.zwak = null; } else if (!blok) vlucht(); K.versie++; return { vallen, raak, door };
  };
  /** Uithalen op een blok; `los` slaat met wat je op dat moment hebt. */
  K.houd = () => { if (blok && !K.klaar && !K.vast) K.vast = K.tijd + 1e-6; };
  K.los = (x, y) => { if (!K.vast) return null; const h = K.haal; K.vast = 0; K.haal = 0; return { ...K.sla(x, y, .3 + h * 1.4), haal: h }; };
  /** Een stap in de tijd. Laat hij het zelf doen (`auto`), dan komt de plek terug waar hij slaat. */
  K.stap = (dt) => {
    K.tijd += dt; K.woede = Math.max(0, K.woede - dt * .3); if (K.zwak && K.tijd > K.zwak.tot) K.zwak = null;
    if (K.vast) { const v = K.tijd - K.vast; K.haal = v < OPLADEN ? (v / OPLADEN) ** 1.3 : v < MOE ? 1 : Math.max(.35, 1 - (v - MOE) * .8); }
    if (!K.auto || K.klaar || K.tijd < K.volgende) return null;
    if (blok) { if (!K.vast) K.houd(); else if (K.haal >= .99) return dichtst(0, .53); return null; }
    K.volgende = K.tijd + .34 - K.woede * .14; const c = K.zwak || dichtst((w() - .5) * .3, .35 + w() * .3); return { x: klem(c.x, -.3, .3), y: c.y };
  };
  return K;
}
