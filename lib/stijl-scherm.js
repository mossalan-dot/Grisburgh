// De browserkant van een stijl (zie lib/stijlen.js). De stylesheet komt al vertaald van de
// server; dit doet alleen wat JavaScript zelf inkleurt: een canvas, een `style=""` en de
// kleuren in een getekende svg. De server zet dit script er alleen in als de campagne een
// andere stijl dan perkament koos. NAAM vult hij in.
(function () {
  const { STIJL, PAPIER, papier, zet, letters, lees, stijlAttr } = window._stijlen, S = STIJL['NAAM'];
  window._stijl = { naam: 'NAAM', iconen: S.iconen, veld: S.veld, grijs: !!S.grijs };

  // Wat wij al vertaalden komt terug als `rgb(…)` zodra JavaScript een ander stukje van
  // hetzelfde element verzet. Zonder dit geheugen zou het elke keer een tint verschuiven.
  const af = new Set();
  const sleutel = (c) => `${c[0]},${c[1]},${c[2]}`;
  const metGeheugen = (s) => ({ ...s, klaar: (k, c) => k[0] === 'r' && af.has(sleutel(c)) });
  const D = metGeheugen(S), P = metGeheugen(papier(S));
  const onthoud = (t) => { for (const m of t.match(/rgba?\([^)]*\)/g) || []) { const c = lees(m); if (c) af.add(sleutel(c)); } return t; };

  // Een canvas zet soms duizenden kleuren per beeld, met steeds een andere doorzichtigheid.
  // Daarom onthouden we de kleur zonder die laatste waarde.
  const bekend = new Map();
  const los = (v) => {
    if (typeof v !== 'string') return v;
    const m = /^rgba\(([^)]*),([^,)]*)\)$/.exec(v), k = m ? m[1] : v;
    let u = bekend.get(k);
    if (u === undefined) {
      u = zet(m ? `rgb(${k})` : v, S, 'los');
      if (m) u = u.slice(4, -1);
      if (bekend.size > 4000) bekend.clear();
      bekend.set(k, u);
    }
    return m ? `rgba(${u},${m[2]})` : u;
  };
  const C = CanvasRenderingContext2D.prototype;
  for (const p of ['fillStyle', 'strokeStyle', 'shadowColor', 'font']) {
    const d = Object.getOwnPropertyDescriptor(C, p);
    Object.defineProperty(C, p, { configurable: true, get: d.get, set(v) { d.set.call(this, p === 'font' ? letters(String(v), S) : los(v)); } });
  }
  const stop = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function (plek, kleur) { stop.call(this, plek, los(kleur)); };

  const VEL = PAPIER.join(',');
  const KLEUR = /#[0-9a-f]{3}|rgb|\bwhite\b|\bblack\b|Cinzel|Crimson|IM Fell/i, SVG = ['fill', 'stroke', 'stop-color'];
  const pas = (e) => {
    if (e.closest('.stijl-staal')) return;   // een staaltje toont juist de kleuren van een andere stijl
    const t = e.getAttribute('style');
    if (t && KLEUR.test(t)) {
      const u = onthoud(stijlAttr(t, e.closest(VEL) ? P : D));
      if (u !== t) e.setAttribute('style', u);
    }
    for (const a of SVG) {
      const v = e.getAttribute(a);
      if (v && v[0] === '#') e.setAttribute(a, onthoud(zet(v, D, 'los')));
    }
  };
  const ZOEK = '[style],[fill^="#"],[stroke^="#"],[stop-color^="#"]';
  new MutationObserver((lijst) => {
    for (const m of lijst) {
      if (m.type === 'attributes') pas(m.target);
      else for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(ZOEK)) pas(n); n.querySelectorAll(ZOEK).forEach(pas); }
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', ...SVG] });
})();
