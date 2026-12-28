// ════════════════════════════════════════════════════════════════════════════
//  DE INKTROL: de technieken van een Monk, geschilderd
// ════════════════════════════════════════════════════════════════════════════
// Elke techniek is een penseelstreek. Je trekt hem zelf over het papier, en een
// figuur van inkt voert uit wat je schilderde. Pas als de laatste haal erop staat
// gaat er een Focus Point af. Laat je halverwege los, dan is er niets gebeurd.
//
// De server zegt welke technieken je hebt en wat ze doen (`acties` met `inkt`);
// uitvoeren gaat langs de gewone `klassekracht`-actie. Het schilderen zelf zit in
// penseel.js. Het tafelscherm gebruikt hetzelfde vel (`maakVel`), dus daar zie je
// dezelfde beweging.
import { api } from './api.js?v=334';
import { pad as padVan } from './paden.js?v=2';
import { figuur, haal, houding, landschap, INKT, ROOD, spat, STAND, vloei, zacht } from './penseel.js?v=2';
import { isStil, slag, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=8';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const knip = (x) => Math.max(0, Math.min(1, x));
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Hoe het klinkt ───────────────────────────────────────────────────────────
export const KLANK = {
  streek: (c, u) => vlaag(c, u, { f: 900, naar: 2600, q: .7, in: .06, duur: .34, vol: .2 }),
  trom: (c, u) => { toon(c, u, { f: 104, naar: 46, duur: .5, vol: .5 }); vlaag(c, u, { f: 420, soort: 'lowpass', duur: .09, vol: .4 }); },
  wind: (c, u) => { vlaag(c, u, { f: 380, naar: 1500, q: 1.6, in: .3, duur: .9, vol: .26 }); toon(c, u, { f: 587, naar: 659, op: .12, in: .12, duur: .7, vol: .05 }); },
  hout: (c, u) => { slag(c, u, 'hout', 1.5, .22); slag(c, u, 'hout', 2, .14, .09); },
  gong: (c, u) => { slag(c, u, 'messing', .28, .2); toon(c, u, { f: 82, duur: 2.4, vol: .22 }); },
};
const klank = (k) => speel(KLANK[k]);

// ── De technieken ────────────────────────────────────────────────────────────
// Het vel is 560 bij 360. `halen(n)` geeft de streken die je trekt; `film(t, i)`
// zegt waar de figuur is terwijl `t` van 0 naar 1 loopt (`i`: na de hoeveelste
// haal). Naast de figuren kan een film spatten, ringen en losse halen geven.
const VLOER = 322, RUST = 92;
const fig = (q, x, y = VLOER, meer = {}) => ({ q, x, y, ...meer });
const stap = (a, b, t, van, tot) => houding(a, b, zacht((t - van) / (tot - van)));
const mengx = (a, b, f) => a + (b - a) * f;
export const TECHNIEK = {
  // Een haal is een slag: de figuur slaat meteen mee.
  flurry: { ms: 620, blijft: 268, halen: (n) => [[[262, 128], [330, 140], [402, 176]], [[402, 268], [340, 236], [270, 226]], [[250, 196], [345, 186], [462, 172]]].slice(0, n), klank: ['trom', 'trom', 'trom'],
    film: (t, i, n) => { const laatst = i === n - 1, x = mengx(i ? 268 : RUST, 268, zacht(t / .3)), slaat = laatst ? 'trap' : i % 2 ? 'hoog' : 'stoot', q = t < .32 ? stap(i ? 'paard' : 'rust', 'paard', t, 0, .3) : t < .48 ? stap('paard', slaat, t, .32, .44) : stap(slaat, 'paard', t, .7, 1), doel = slaat === 'hoog' ? [352, 170] : slaat === 'trap' ? [352, 208] : [366, 208];
      return { fig: [...(t < .3 && !i ? [.12, .24].map((d, k) => fig(STAND.paard, x - d * 260, VLOER, { spook: true, alpha: .6 - k * .25 })) : []), fig(q, x)], spat: [{ x: doel[0], y: doel[1], maat: laatst ? 21 : 14, hoek: laatst ? -.5 : 0, groei: (t - .43) / .2, zaad: `f${i}` }] }; } },
  patient: { ms: 2100, halen: () => [[[372, 62], [432, 112], [450, 184], [430, 258], [370, 312]]], klank: ['hout'],
    film: (t) => { const x = mengx(RUST, 322, zacht(t / .28)), q = t < .3 ? stap('rust', 'wacht', t, .1, .3) : t < .86 ? STAND.wacht : stap('wacht', 'rust', t, .86, 1), tik = [[.4, 120], [.55, 235], [.68, 170]];
      // Wat eraan komt breekt op de boog.
      return { fig: [fig(q, x)], haal: tik.filter(([w]) => t > w - .1 && t < w + .16).map(([w, y], i) => ({ p: [[556 - knip((t - w + .1) / .1) * 70, y - 12], [540 - knip((t - w + .1) / .1) * 82, y]], dikte: 5, zaad: `p${i}` })), spat: tik.map(([w, y], i) => ({ x: 452, y, maat: 9, hoek: 0, groei: (t - w) / .1, zaad: `ps${i}` })) }; } },
  step: { ms: 2000, halen: () => [[[150, 268], [210, 176], [278, 262], [346, 132], [420, 232], [508, 112]]], klank: ['wind'],
    film: (t) => { const baan = STEP_BAAN, plek = (u) => baan[Math.round(knip(u) * (baan.length - 1))], u = zacht((t - .1) / .62), op = t < .1 ? 0 : t < .72 ? 1 : 0, p = plek(u);
      if (t < .1) return { fig: [fig(stap('rust', 'laag', t, 0, .1), RUST)] };
      if (t >= .72) return { fig: [fig(stap('sprong', 'laag', t, .72, .82), 508, mengx(230, VLOER, zacht((t - .72) / .1)), { alpha: 1 - knip((t - .9) / .1) }), fig(STAND.rust, RUST, VLOER, { alpha: knip((t - .9) / .1) })], spat: [{ x: 508, y: VLOER, maat: 9, hoek: -1.6, groei: (t - .81) / .1, zaad: 'st' }] };
      return { fig: [...[.21, .14, .07].map((d, k) => { const q = plek(u - d); return fig(STAND.sprong, q[0], q[1] + 72, { spook: true, alpha: (.25 + k * .2) * op }); }), fig(STAND.sprong, p[0], p[1] + 72)] }; } },
  stun: { ms: 2000, halen: () => [Array.from({ length: 27 }, (_, i) => { const h = -2.2 + i * .47, r = 84 - i * 2.95; return [398 + r * Math.cos(h), 176 + r * .95 * Math.sin(h)]; })], klank: ['trom'],
    film: (t) => { const x = mengx(RUST, 292, zacht(t / .3)), q = t < .34 ? stap('rust', 'paard', t, 0, .3) : t < .78 ? stap('paard', 'stoot', t, .34, .42) : stap('stoot', 'rust', t, .78, 1);
      return { fig: [fig(q, x)], spat: [{ x: 394, y: 190, maat: 17, groei: (t - .41) / .12, zaad: 'stun' }], ring: [0, .1, .2].map(d => ({ x: 396, y: 184, r: 120 * knip((t - .42 - d) / .4), alpha: .7 * (1 - knip((t - .42 - d) / .4)) })) }; } },
  deflect: { ms: 1700, halen: () => [[[506, 84], [418, 138], [330, 208], [424, 246], [512, 268]]], klank: ['hout'],
    film: (t) => { const x = mengx(RUST, 264, zacht(t / .2)), q = t < .34 ? stap('rust', 'vang', t, .05, .2) : t < .75 ? stap('vang', 'paard', t, .36, .5) : stap('paard', 'rust', t, .75, 1), heen = knip((t - .2) / .16), terug = knip((t - .36) / .3), p = terug ? [mengx(318, 560, terug), mengx(184, 330, terug)] : [mengx(560, 318, heen), mengx(66, 184, heen)], d = terug ? [26, 15] : [-26, 13];
      return { fig: [fig(q, x)], haal: heen > 0 && terug < 1 ? [{ p: [[p[0] - d[0], p[1] - d[1]], p], dikte: 6, zaad: 'pijl', kleur: ROOD }] : [], spat: [{ x: 318, y: 186, maat: 13, hoek: .5, groei: (t - .35) / .12, zaad: 'df' }] }; } },
  redirect: { ms: 1900, halen: () => [[[508, 262], [416, 262], [330, 232], [318, 162], [386, 120], [506, 132]]], klank: ['trom'],
    film: (t) => { const x = 270 - (1 - zacht(t / .2)) * (270 - RUST), draait = t > .3 && t < .52, q = t < .3 ? stap('rust', 'vang', t, .05, .2) : t < .52 ? stap('vang', 'hoog', t, .3, .5) : t < .78 ? STAND.hoog : stap('hoog', 'rust', t, .78, 1), heen = knip((t - .14) / .16), weg = knip((t - .5) / .2), p = weg ? [mengx(350, 600, weg), mengx(172, 150, weg)] : [mengx(560, 316, heen), mengx(270, 190, heen)];
      return { fig: [fig(q, x, VLOER, { kijk: draait && t > .36 && t < .45 ? -1 : 1 })], haal: heen > 0 && weg < 1 && !draait ? [{ p: weg ? [[p[0] - 34, p[1] + 3], p] : [[p[0] + 28, p[1] + 8], p], dikte: weg ? 9 : 6, kleur: ROOD, zaad: 'rd' }] : [], spat: [{ x: 360, y: 172, maat: 19, groei: (t - .5) / .12, zaad: 'rs' }], ring: t > .3 && t < .56 ? [{ x: 292, y: 196, r: 46 + 30 * knip((t - .3) / .2), alpha: .6 * (1 - knip((t - .42) / .14)) }] : [] }; } },
  survivor: { ms: 1900, halen: () => [[[338, 318], [326, 246], [348, 172], [334, 60]]], klank: ['gong'],
    film: (t) => { const x = mengx(RUST, 262, zacht(t / .2)); return { fig: [fig(t < .2 ? stap('rust', 'laag', t, .05, .2) : t < .42 ? STAND.laag : t < .82 ? stap('laag', 'vuist', t, .42, .6) : stap('vuist', 'rust', t, .85, 1), x)], ring: [0, .12].map(d => ({ x: 262, y: 206, r: 130 * knip((t - .56 - d) / .32), alpha: .6 * (1 - knip((t - .56 - d) / .32)) })) }; } },
  superior: { ms: 2300, halen: () => [[[176, 300], [252, 176], [300, 226], [372, 70], [446, 214], [520, 300]]], klank: ['gong'],
    film: (t) => { const x = mengx(RUST, 346, zacht(t / .24)); return { fig: [fig(t < .26 ? stap('rust', 'paard', t, 0, .24) : t < .86 ? stap('paard', 'hemel', t, .28, .46) : stap('hemel', 'rust', t, .86, 1), x)], ring: [0, .1, .2, .3].map(d => ({ x: 346, y: 196, r: 60 + 150 * knip((t - .42 - d) / .34), alpha: t < .42 + d ? 0 : .55 * (1 - knip((t - .42 - d) / .34)) })) }; } },
  // De ensō: één cirkel in één adem.
  metabolism: { ms: 3000, halen: () => [Array.from({ length: 25 }, (_, i) => { const h = 1.95 + i * .245; return [330 + 128 * Math.cos(h), 190 + 122 * Math.sin(h)]; })], klank: ['gong'],
    film: (t) => { const adem = Math.sin(t * 12) * 3, x = mengx(RUST, 330, zacht(t / .2)); return { fig: [fig(t < .3 ? stap('rust', 'zit', t, .14, .3) : t < .84 ? STAND.zit : stap('zit', 'rust', t, .84, 1), x, mengx(VLOER, 262 + adem, zacht((t - .16) / .2) * (1 - zacht((t - .84) / .12))))], ring: [.3, .5, .7].map(d => ({ x: 330, y: 212, r: 26 + 92 * knip((t - d) / .26), alpha: t < d ? 0 : .5 * (1 - knip((t - d) / .26)) })) }; } },
};
const STEP_BAAN = vloei(TECHNIEK.step.halen()[0], 6);

/** Het tekentje van een techniek: zijn eigen halen, heel klein. */
export const teken = (id, n = 1) => { const l = TECHNIEK[id].halen(n), al = l.flat(), xs = al.map(p => p[0]), ys = al.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), b = Math.max(...xs) - x0, h = Math.max(...ys) - y0, m = Math.max(b, h);
  return `<svg class="ir-teken" viewBox="${[x0 - (m - b) / 2 - m * .09, y0 - (m - h) / 2 - m * .09, m * 1.18, m * 1.18].map(Math.round).join(' ')}" aria-hidden="true">${l.map(p => `<path d="M${vloei(p, 14).map(q => q.map(Math.round).join(' ')).join('L')}" stroke-width="${Math.round(m * .11)}"/>`).join('')}</svg>`; };

// ── Het vel ──────────────────────────────────────────────────────────────────
/**
 * Een canvas dat zichzelf bijhoudt. De tekening volgt uit een handvol getallen
 * (welke techniek, hoeveel halen erop, hoe ver de film is), dus een andere maat
 * of een gemist beeld maakt niets uit. `klaar(i)` wordt geroepen na elke haal.
 */
export function maakVel(doek, { klaar = () => {}, stem = klank } = {}) {
  const ctx = doek.getContext('2d'), berg = document.createElement('canvas');
  let id = '', n = 1, halen = [], gidsen = [], af = 0, eigen = [], nu = null, spook = null, film = null, stopt = false, maat = '', x0 = 0, y0 = 0, s = 1, raf = 0, laatst = 0, auto = 0, bleek = 0, pad = null;
  const past = () => {
    const r = doek.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), b = Math.round(r.width * d), h = Math.round(r.height * d); if (!b || !h) return false;
    if (maat !== `${b}x${h}`) { maat = `${b}x${h}`; doek.width = berg.width = b; doek.height = berg.height = h; landschap(berg.getContext('2d'), b, h, pad); }
    s = Math.min(b / 560, h / 360); x0 = (b - 560 * s) / 2; y0 = (h - 360 * s) / 2; return true;
  };
  const op = (e) => { const r = doek.getBoundingClientRect(), d = doek.width / r.width; return [((e.clientX - r.left) * d - x0) / s, ((e.clientY - r.top) * d - y0) / s]; };
  const dikte = () => (id === 'metabolism' ? 34 : id === 'stun' ? 20 : 27);
  function schilder(tijd) {
    if (!past()) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(berg, 0, 0); ctx.setTransform(s, 0, 0, s, x0, y0);
    const t = tijd / 1000, ft = film ? knip((tijd - film.van) / film.ms) : 0, beeld = film ? TECHNIEK[id].film(ft, film.i, n) : { fig: [fig(STAND[af && af < n ? 'paard' : 'rust'], af && af < n ? TECHNIEK[id].blijft || RUST : RUST)] };
    // De voorgetekende lijn, zolang er nog iets te trekken valt.
    if (id && af < n && !auto) for (let i = n - 1; i >= af; i--) {
      const g = gidsen[i]; ctx.save(); ctx.globalAlpha = i === af ? 1 : .35; ctx.strokeStyle = 'rgba(60,48,34,.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.setLineDash([1, 9]); ctx.beginPath(); g.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.setLineDash([]);
      if (i === af && !nu) {
        const adem = rustig() ? 0 : Math.sin(t * 3.4) * 2.4, v = rustig() ? .3 : (t * .42) % 1.25; ctx.fillStyle = pad?.kleur || ROOD; ctx.beginPath(); ctx.arc(...g[0], 9 + adem, 0, 7); ctx.fill();
        if (v < 1) { ctx.globalAlpha = .75 * Math.sin(v * Math.PI); ctx.fillStyle = INKT; ctx.beginPath(); ctx.arc(...g[Math.round(v * (g.length - 1))], 5, 0, 7); ctx.fill(); }
      }
      ctx.restore();
    }
    const flets = film ? 1 - .5 * zacht(ft * 4) : bleek ? .5 : 1;
    eigen.forEach((p, i) => haal(ctx, p, { dikte: dikte(), droog: .42, zaad: `${id}${i}`, alpha: n > 1 && i === eigen.length - 1 && ft < .5 ? 1 : flets }));
    if (nu && nu.p.length > 1) haal(ctx, vloei(nu.p, 5), { dikte: dikte(), droog: .4, zaad: `${id}${af}` });
    if (spook) { const f = 1 - knip((tijd - spook.van) / 420); if (f > 0) haal(ctx, spook.p, { dikte: dikte() * (1 + (1 - f) * .3), droog: .7, zaad: `${id}${af}`, alpha: f * .6 }); else spook = null; }
    for (const r of beeld.ring || []) if (r.r > 1 && r.alpha > .01) { ctx.save(); ctx.globalAlpha = r.alpha; ctx.strokeStyle = pad?.kleur || INKT; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * .93, .6, 6); ctx.stroke(); ctx.restore(); }
    for (const h of beeld.haal || []) haal(ctx, vloei(h.p, 4), { droog: .5, druk: 'spits', ...h });
    const band = pad?.kleur || ROOD, tel = rustig() ? 0 : t;
    for (const f of beeld.fig) if ((f.alpha ?? 1) > .02) {
      // Astral Self: een tweede lichaam, veel groter, achter het eerste. Shadow: hij is nooit op één plek.
      if (pad?.echo && !f.spook) figuur(ctx, f.q, f.x, f.y + 6, { ...f, maat: 2 * pad.echo, spook: true, alpha: (f.alpha ?? 1) * (film ? .75 : .4), band, verf: pad.kleur, t: tel });
      if (pad?.spook && !f.spook) for (let k = pad.spook; k; k--) figuur(ctx, f.q, f.x - (film ? 24 : 9) * k * (f.kijk || 1) + Math.sin(tel * 1.7 + k * 2) * 3, f.y, { ...f, spook: true, alpha: (f.alpha ?? 1) * .5 / k, band, verf: pad.kleur, t: tel });
      figuur(ctx, f.q, f.x, f.y, { ...f, band, t: tel });
    }
    for (const p of beeld.spat || []) if (p.groei > 0) spat(ctx, p.x, p.y, { ...p, alpha: 1 - knip((ft - .8) / .2) });
    if (film && ft >= 1) { const f = film; film = null; if (f.i === n - 1) bleek = 1; f.ok(); }
  }
  const lus = (tijd) => {
    raf = 0; if (stopt || !doek.isConnected) return;
    // Zolang er niets gebeurt ademt het vel alleen: dat hoeft geen zestig keer per seconde.
    if (nu || film || spook || auto || tijd - laatst > 70) { laatst = tijd; schilder(tijd); }
    raf = requestAnimationFrame(lus);
  };
  const speelFilm = (i) => new Promise(ok => { const T = TECHNIEK[id]; film = { i, van: performance.now(), ms: rustig() ? 60 : T.ms, ok }; });
  // Een haal is klaar. Tussen twee halen door mag je de volgende al trekken: de film breekt dan af.
  function gehaald(p) {
    eigen.push(p); nu = null; const i = af++; if (film) { film.ok(); film = null; } stem('streek'); setTimeout(() => stem(TECHNIEK[id].klank[i] || TECHNIEK[id].klank[0]), rustig() ? 0 : TECHNIEK[id].ms * (n > 1 ? .4 : .34));
    klaar(i, speelFilm(i));
  }
  const vel = {
    /** Welke subclass: dat bepaalt het landschap en de tweede kleur. */
    pad(sub) { const p = padVan(sub); if (p?.re !== pad?.re || p?.kleur !== pad?.kleur) { pad = p; maat = ''; } },
    zet(naar, slagen = 1) { auto = 0; id = naar; n = slagen; halen = id ? TECHNIEK[id].halen(n) : []; gidsen = halen.map(h => vloei(h, 6)); vel.schoon(); },
    schoon() { af = 0; eigen = []; nu = null; film?.ok(); film = null; bleek = 0; auto = 0; },
    get af() { return af; }, get bezig() { return !!(film || auto || nu); },
    /** Trek de overige halen vanzelf. */
    async vanzelf() {
      const mijn = ++auto;
      while (af < n && auto === mijn && !stopt) {
        const g = gidsen[af], ms = rustig() ? 0 : 340 + g.length * 5, van = performance.now(); nu = { p: [g[0]], i: 0 };
        while (performance.now() - van < ms) { if (auto !== mijn || stopt) return; nu = { p: g.slice(0, Math.max(2, Math.round(g.length * zacht((performance.now() - van) / ms)))) }; await wacht(16); }
        if (auto !== mijn || stopt) return; gehaald(g); if (af < n) await wacht(rustig() ? 0 : TECHNIEK[id].ms * .85);
      }
      if (auto === mijn) auto = 0;
    },
    neer(e) { if (!id || af >= n || auto) return false; const p = op(e), g = gidsen[af]; if (Math.hypot(p[0] - g[0][0], p[1] - g[0][1]) > 58) return false; nu = { p: [p], i: 0 }; return true; },
    trek(e) {
      if (!nu || auto) return; const p = op(e), g = gidsen[af], v = nu.p[nu.p.length - 1]; if (Math.hypot(p[0] - v[0], p[1] - v[1]) < 3) return; nu.p.push(p);
      // Je hoeft de lijn niet te raken, wel te volgen: het volgende stukje telt als je er in de buurt komt.
      for (let k = Math.min(g.length - 1, nu.i + 9); k > nu.i; k--) if (Math.hypot(p[0] - g[k][0], p[1] - g[k][1]) < 40) { nu.i = k; break; }
      if (nu.i >= g.length - 2) gehaald(vloei(nu.p, 6));
    },
    los() { if (!nu || auto) return true; const g = gidsen[af], ver = nu.i / (g.length - 1); if (ver > .9) { gehaald(vloei(nu.p, 6)); return true; } spook = nu.p.length > 1 ? { p: vloei(nu.p, 6), van: performance.now() } : null; nu = null; return false; },
    start() { stopt = false; if (!raf) raf = requestAnimationFrame(lus); }, stop() { stopt = true; auto = 0; film?.ok(); film = null; cancelAnimationFrame(raf); raf = 0; }, schilder: () => schilder(performance.now()),
  };
  return vel;
}

// ── De rol ───────────────────────────────────────────────────────────────────
let _h = null, _vel = null, _op = '', _bezig = false, _oefen = false;
const monk = () => _h?.kracht()?.klassen.find(k => k.id === 'monk'), lijst = () => monk()?.acties.filter(a => a.inkt) || [];
const focus = () => monk()?.bronnen.find(b => b.key === 'focus'), actie = () => lijst().find(a => a.id === _op);
const mag = () => !_oefen && !!actie()?.beschikbaar;

function _bouw() {
  if ($('ir-overlay')) return;
  const el = document.createElement('div'); el.id = 'ir-overlay'; el.className = 'sb-overlay ir-overlay';
  el.innerHTML = `
    <div class="sb-balk"><button class="sb-balk-knop" id="ir-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="ir-geluid"></button>${window._helpBtn?.('inktrol') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="ir-dicht" title="Rol dicht" aria-label="Rol dicht">${ic('x')}</button></span></div>
    <div class="ir-rol"><i class="ir-stok"></i>
      <div class="ir-papier">
        <div class="ir-beeld"><canvas id="ir-doek" role="img"></canvas><div class="ir-focus" id="ir-focus"></div><div class="ir-uitslag" id="ir-uitslag" aria-live="polite"></div></div>
        <div class="ir-zij" id="ir-zij"></div>
        <div class="ir-rij" id="ir-rij"></div>
        <div class="pc-beheer ir-beheer" id="ir-beheer"><div class="pc-beheer-kop"><h2>Hoe jij ze noemt</h2>
          <button class="sb-inhoud-dicht" id="ir-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div><div class="pc-lijst" id="ir-lijst"></div></div>
      </div><i class="ir-stok"></i></div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('ir-dicht', sluit); op('ir-beheer-knop', () => _beheer(!_open())); op('ir-beheer-dicht', () => _beheer(false));
  op('ir-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('hout'); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-ir]'); if (!k) return;
    ({ kies: () => _kies(k.dataset.w), auto: () => _auto(), oefen: () => { _oefen = !_oefen; _tekenZij(); } })[k.dataset.ir]?.();
  });
  $('ir-lijst').addEventListener('change', (e) => { const i = e.target.closest('[data-naam]'); if (i) _noem(i.dataset.naam, i.value); });
  const doek = $('ir-doek'); _vel = maakVel(doek, { klaar: _gehaald });
  doek.addEventListener('pointerdown', (e) => { if (_bezig && _vel.af >= (actie()?.inkt.slagen || 1)) return; if (!_vel.bezig || _vel.af) { if (_vel.neer(e)) { e.preventDefault(); try { doek.setPointerCapture(e.pointerId); } catch { /* een muis zonder knop */ } _leeg(); } } });
  doek.addEventListener('pointermove', (e) => { for (const p of e.getCoalescedEvents?.() || [e]) _vel.trek(p); });
  for (const s of ['pointerup', 'pointercancel']) doek.addEventListener(s, () => { if (!_vel.los()) _zeg('Volg de lijn tot het eind'); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return; if (_open()) _beheer(false); else sluit(); });
}
const _open = () => $('ir-beheer').classList.contains('is-open');
function _tekenGeluid() { const k = $('ir-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
const _leeg = () => { $('ir-uitslag').innerHTML = ''; $('ir-uitslag').className = 'ir-uitslag'; };
const _zeg = (t) => { $('ir-uitslag').className = 'ir-uitslag is-aan is-zacht'; $('ir-uitslag').innerHTML = `<span>${esc(t)}</span>`; };

function _teken() {
  if (!lijst().length) return; _vel.pad(monk().pad); if (!actie()) { _op = lijst()[0].id; _vel.zet(_op, actie().inkt.slagen); }
  _tekenFocus(); _tekenZij(); const rij = $('ir-rij'), x = rij.scrollLeft;
  rij.innerHTML = lijst().map(a => `<button class="ir-zegel${a.id === _op ? ' is-op' : ''}${a.beschikbaar ? '' : ' is-op-is-op'}" data-ir="kies" data-w="${a.id}" aria-pressed="${a.id === _op}">${teken(a.id, a.inkt.slagen)}<span>${esc(a.inkt.eigen || a.label)}</span></button>`).join(''); rij.scrollLeft = x;
  const op = rij.querySelector('.is-op'); if (op) { const a = op.getBoundingClientRect(), b = rij.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) rij.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
}
function _tekenFocus() { const f = focus(); $('ir-focus').innerHTML = f ? `<b>Focus Points</b><span title="${f.over} van ${f.max}">${Array.from({ length: f.max }, (_, i) => `<i class="${i < f.over ? 'is-vol' : ''}"></i>`).join('')}</span>` : ''; }
function _tekenZij() {
  const a = actie(), y = $('ir-zij').scrollTop; if (!a) return;
  $('ir-doek').setAttribute('aria-label', `Trek de penseelstreek van ${a.label}`);
  $('ir-zij').innerHTML = `${a.inkt.eigen ? `<p class="ir-eigen">${esc(a.inkt.eigen)}</p>` : ''}<h1>${esc(a.label)}</h1>
    <p class="ir-feiten"><span>${a.kost ? `${a.kost} Focus Point${a.kost > 1 ? 's' : ''}` : 'Kost geen Focus'}</span>${a.formule ? `<span>${esc(a.formule)}</span>` : ''}${a.id === 'stun' ? `<span>${esc((a.regel.match(/DC \d+/) || [''])[0])}</span>` : ''}</p>
    ${a.beschikbaar ? '' : `<p class="ir-op">${esc(a.waarom === 'Niets meer over' ? 'Je Focus Points zijn op' : a.waarom)}. Oefenen mag altijd.</p>`}
    <div class="ir-knoppen"><button class="ir-knop" data-ir="auto">${ic('play')} Schilder het voor me</button>${a.beschikbaar ? `<button class="ir-knop ir-knop--licht" data-ir="oefen" aria-pressed="${_oefen}">${ic(_oefen ? 'check' : 'feather')} Oefenen</button>` : ''}</div>
    <div class="ir-tekst">${a.inkt.tekst.map(t => `<p>${esc(t)}</p>`).join('')}</div>${SRD}`;
  $('ir-zij').scrollTop = y; window.glossary?.applyDom?.($('ir-zij').querySelector('.ir-tekst'));
}
function _kies(id) { if (_bezig) return; if (_open()) _beheer(false); _op = id; _leeg(); _vel.zet(id, actie().inkt.slagen); klank('hout'); _teken(); $('ir-zij').scrollTop = 0; }
function _auto() { if (_bezig || _vel.bezig) return; if (_vel.af >= actie().inkt.slagen) _vel.schoon(); _leeg(); _vel.vanzelf(); }

// Na elke haal. Pas bij de laatste gaat het verzoek de deur uit; de uitslag komt als de figuur klaar is.
async function _gehaald(i, film) {
  const a = actie(); if (i < a.inkt.slagen - 1) return;
  const geef = mag(); _bezig = true;
  try {
    let u = null;
    if (geef) {
      _h.eigenKlik?.();
      const [r] = await Promise.all([api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'monk', actie: a.id }).catch(e => { window._showToast?.(e?.message || 'Dat lukte niet'); return null; }), film]);
      u = r?.uitkomst; await _h.ververs(); _tekenFocus(); _tekenZij();
    } else await film;
    if (u) _uitslag(a, u); else if (!geef) _zeg('Goed getroffen');
    await wacht(rustig() ? 0 : u?.getal != null ? 1500 : 700);
  } finally { _bezig = false; const af = _vel.af; _teken(); if (af && $('ir-overlay').classList.contains('sb-open')) setTimeout(() => { if (!_bezig && !_vel.bezig && _vel.af === af) _vel.schoon(); }, 1300); }
}
function _uitslag(a, u) {
  const el = $('ir-uitslag'); el.className = 'ir-uitslag';
  el.innerHTML = `<b>${esc(a.inkt.eigen || u.woord || a.label)}</b>${u.getal != null ? `<em>${u.getal}</em>` : ''}<span>${esc(String(u.tekst || '').replace(/^\d+ · /, ''))}</span>`;
  void el.offsetWidth; el.classList.add('is-aan');
}

// ── Beheer ───────────────────────────────────────────────────────────────────
function _beheer(aan) {
  if (aan === _open() || _bezig) return;
  $('ir-beheer').classList.toggle('is-open', aan); $('ir-beheer-knop').classList.toggle('active', aan); if (aan) _tekenLijst(); else _teken();
}
function _tekenLijst() { $('ir-lijst').innerHTML = `<div class="pc-rijen">${lijst().map(a => `<label class="pc-rij ir-naamrij">${teken(a.id, a.inkt.slagen)}<span><b>${esc(a.label)}</b><input type="text" class="sb-toc-search" data-naam="${a.id}" maxlength="40" value="${esc(a.inkt.eigen)}" placeholder="Jouw naam"></span></label>`).join('')}</div>`; }
async function _noem(id, naam) { try { await api.put(`/characters/${_h.id}/klassekracht/inktrol`, { namen: { [id]: naam } }); await _h.ververs(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } }

// ── Op het tafelscherm ───────────────────────────────────────────────────────
/** Hetzelfde vel, over het hele scherm, en het schildert zichzelf. */
export async function moment(d) {
  document.getElementById('kk-moment')?.remove(); const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment ir-moment';
  el.innerHTML = `<canvas></canvas><div class="ir-moment-tekst"><b>${esc(d.inkt.eigen || d.woord)}</b>${d.getal != null ? `<em>${d.getal}</em>` : ''}<span>${esc(d.naam)} · ${esc(d.inkt.eigen ? `${d.woord} · ` : '')}${esc(String(d.tekst || '').replace(/^\d+ · /, ''))}</span></div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan');
  let laatste = Promise.resolve(); const vel = maakVel(el.querySelector('canvas'), { klaar: (i, film) => { laatste = film; } }); vel.pad(d.pad); vel.zet(d.actie, d.inkt.slagen); vel.start(); await wacht(rustig() ? 0 : 650);
  await vel.vanzelf(); await Promise.race([laatste, wacht(4000)]); el.classList.add('is-vol'); await wacht(d.getal != null ? 3400 : 2600); el.classList.add('is-weg'); await wacht(900); vel.stop(); el.remove();
}
/** Hoort dit bericht bij de inktrol? */
export const kan = (d) => !!(d?.inkt && TECHNIEK[d.actie]);

export function openen(h) {
  _h = h; if (!lijst().length) return;
  _bouw(); wek(); _tekenGeluid(); _oefen = false; _op = lijst().some(a => a.id === h.naar) ? h.naar : lijst()[0].id; _leeg();
  $('ir-beheer').classList.remove('is-open'); $('ir-beheer-knop').classList.remove('active');
  const ov = $('ir-overlay'); ov.style.display = ''; _vel.pad(monk().pad); _vel.zet(_op, actie().inkt.slagen); _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _vel.start(); klank('streek');
}
export function sluit() {
  const ov = $('ir-overlay'); if (!ov) return;
  _vel.stop(); ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 520);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in een techniek. */
export function bijgewerkt() {
  const ov = $('ir-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return;
  if (!lijst().length) return sluit(); if (_open()) { if (!ov.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') _tekenLijst(); } else if (!_vel.bezig) _teken();
}
