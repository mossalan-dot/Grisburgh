// De ganzenveer: schrijven met een brede pen, en een handtekening bewaren.
//
// Een streep is een rij hele getallen (x, y, x, y, …). Een brede pen staat altijd in
// dezelfde stand; daarom is een haal met de pen mee dun en een haal ertegenin dik. Dat
// is alles wat er nodig is om vingergekrabbel op schoonschrift te laten lijken: elk
// stukje streep is een vierhoek tussen twee standen van dezelfde punt.
import { kromme, reeks } from './sigil.js?v=4';

const r1 = (x) => Math.round(x * 10) / 10, HOEK = -.72;
/** Hoe lang al die strepen samen zijn. */
export const lengte = (strepen) => strepen.reduce((n, s) => { for (let i = 2; i < s.length; i += 2) n += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return n; }, 0);

/** De inkt van een paar strepen als één svg-pad. `deel` (0 tot 1) is hoe ver de pen is. */
export function inkt(strepen, { dik = 3.4, deel = 1 } = {}) {
  const vx = Math.cos(HOEK) * dik / 2, vy = Math.sin(HOEK) * dik / 2; let over = lengte(strepen) * deel, d = '';
  for (const s of strepen) {
    if (over <= 0) break;
    for (let i = 2; i < s.length && over > 0; i += 2) {
      let [x, y, a, b] = [s[i - 2], s[i - 1], s[i], s[i + 1]]; const l = Math.hypot(a - x, b - y); if (!l) continue;
      if (l > over) { a = x + (a - x) * over / l; b = y + (b - y) * over / l; } over -= l;
      // Alle vierhoeken draaien dezelfde kant op, anders heffen twee halen over elkaar elkaar op.
      const v = (a - x) * vy - (b - y) * vx > 0 ? 1 : -1, p = vx * v, q = vy * v;
      d += `M${r1(x - p)} ${r1(y - q)}L${r1(a - p)} ${r1(b - q)}L${r1(a + p)} ${r1(b + q)}L${r1(x + p)} ${r1(y + q)}Z`;
    }
  }
  return d;
}
/** Een handtekening als plaatje, op de maat waarin hij gezet is. */
export const handSvg = (strepen, klas = 'gv-hand', deel = 1) => `<svg class="${klas}" viewBox="0 0 300 100" aria-hidden="true"><path d="${inkt(strepen, { deel })}" fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/></svg>`;

/** Een krabbel bij een naam, voor wie niet zelf tekent: elke naam zijn eigen hand, elke keer dezelfde. */
export function krabbel(naam, { b = 300, h = 100 } = {}) {
  const los = reeks(`hand ${naam}`), n = Math.max(3, Math.min(9, String(naam).replace(/\s.*$/, '').length)), y0 = h * .62, p = [];
  // Een grote lus voor de hoofdletter, dan golven, en een zwierige staart terug onder de naam door.
  let x = b * .1; p.push([x, y0 * .5], [x + b * .05, h * .14], [x + b * .02, h * .5], [x - b * .03, h * .84], [x + b * .06, h * .7], [x + b * .1, y0]); x += b * .1;
  const pas = b * .56 / n;
  for (let i = 0; i < n; i++) { const hoog = los() < .3 ? .46 : .17 + los() * .1, diep = los() < .2 ? .24 : .03; p.push([x + pas * .34, y0 - h * hoog], [x + pas * .56, y0 - h * hoog * .4], [x + pas * .72, y0 + h * diep], [x + pas, y0 - h * .03]); x += pas; }
  p.push([x + b * .09, y0 - h * .16], [x + b * .11, y0 + h * .1], [b * .55, y0 + h * .27], [b * .24, y0 + h * .24], [b * .5, y0 + h * .19], [Math.min(b - 6, x + b * .06), y0 + h * .25]);
  return [kromme(p, 5).flatMap(([a, c]) => [Math.round(Math.max(3, Math.min(b - 3, a))), Math.round(Math.max(3, Math.min(h - 3, c)))])];
}

/**
 * Laat iemand schrijven in `svg`. Elke keer dat de pen loskomt gaat `na(strepen)` af;
 * `kras` klinkt onderweg. Geeft `{ strepen, wis, stop }` terug.
 */
export function maakPen(svg, { dik = 3.4, na, kras, begin } = {}) {
  const pad = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pad.setAttribute('class', 'gv-inkt'); svg.append(pad);
  const strepen = []; let nu = null, uit = false, sinds = 0;
  const punt = (e) => { const m = svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [Math.round(p.x), Math.round(p.y)]; };
  const teken = () => pad.setAttribute('d', inkt(strepen, { dik }));
  const neer = (e) => { if (uit) return; const p = punt(e); if (!p) return; e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch { /* oude browser */ } nu = [...p, p[0] + 1, p[1] + 1]; strepen.push(nu); teken(); begin?.(); };
  const sleep = (e) => { if (!nu || uit) return; for (const s of e.getCoalescedEvents?.() || [e]) { const p = punt(s); if (p && Math.hypot(p[0] - nu.at(-2), p[1] - nu.at(-1)) >= 2.5) nu.push(...p); } teken(); if (performance.now() - sinds > 90) { sinds = performance.now(); kras?.(); } };
  const los = () => { if (!nu) return; nu = null; if (!uit) na?.(strepen); };
  svg.addEventListener('pointerdown', neer); svg.addEventListener('pointermove', sleep); svg.addEventListener('pointerup', los); svg.addEventListener('pointercancel', los);
  return { strepen, wis() { strepen.length = 0; teken(); }, stop() { uit = true; nu = null; } };
}
