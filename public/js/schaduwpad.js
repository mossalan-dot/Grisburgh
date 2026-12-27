// Het schaduwpad van de Rogue: vind je doelwit in het donker, blijf uit het
// licht van zijn lantaarn en sla toe van achteren. De regels staan in
// sluipspel.js; hier staan de plekken, het licht en het scherm eromheen.
import { GEWOON, hoofd, sluier, spoor, wapen } from './sluiers.js?v=1';
import { api } from './api.js?v=334';
import { reeks } from './sigil.js?v=4';
import { DIK, HALF, P, VER, maakDoolhof, maakSpel, midden, straal, vak, verschil, ziet } from './sluipspel.js?v=1';
import { isStil, slag, speel, toon, vlaag, wek, zetStil } from './werkbank-klank.js?v=6';

const $ = (id) => document.getElementById(id), ic = (n, o) => window.icon?.(n, o) || '', wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const knip = (x) => Math.max(0, Math.min(1, x)), zacht = (x) => { x = knip(x); return x * x * (3 - 2 * x); };

const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

// ── Klank ────────────────────────────────────────────────────────────────────
const KLANK = {
  // Zijn laarzen: hoe dichterbij, hoe harder.
  stap: (c, u, { dicht = .5 }) => { toon(c, u, { f: 104, naar: 62, duur: .09, vol: .05 + .24 * dicht }); vlaag(c, u, { f: 700, q: .8, duur: .05, vol: .03 + .12 * dicht }); },
  merkt: (c, u) => { toon(c, u, { f: 440, naar: 620, vorm: 'triangle', in: .02, duur: .2, vol: .12 }); },
  gezien: (c, u) => { toon(c, u, { f: 740, naar: 700, vorm: 'sawtooth', duur: .16, vol: .09 }); toon(c, u, { f: 988, vorm: 'sawtooth', op: .1, duur: .3, vol: .08 }); vlaag(c, u, { f: 900, naar: 300, q: .5, op: .3, in: .04, duur: .5, vol: .24 }); },
  raak: (c, u) => { vlaag(c, u, { f: 900, naar: 5200, q: 1.4, in: .05, duur: .13, vol: .24 }); slag(c, u, 'staal', 1.5, .1, .1); toon(c, u, { f: 120, naar: 48, op: .13, duur: .3, vol: .38 }); },
  hart: (c, u) => { toon(c, u, { f: 62, naar: 44, duur: .12, vol: .32 }); toon(c, u, { f: 58, naar: 40, op: .17, duur: .13, vol: .22 }); },
  kist: (c, u) => vlaag(c, u, { f: 520, naar: 900, q: .7, in: .04, duur: .14, vol: .12 }),
  open: (c, u) => { vlaag(c, u, { f: 340, naar: 900, q: .6, in: .2, duur: .5, vol: .16 }); },
};
const klank = (soort, wat = {}) => speel(KLANK[soort], wat);

// ── De plekken ───────────────────────────────────────────────────────────────
// Elke plek tekent zijn vloer en muren op klaarlichte dag; het donker komt er
// daarna overheen. `u` is hoeveel pixels een vakje breed is.
const vlek = (c, r, x, y, b, h, kleur) => { c.fillStyle = kleur; c.beginPath(); c.roundRect(x, y, b, h, Math.min(b, h) * r); c.fill(); };
const blokken = (c, t, x, y, b, h, n, kleuren, voeg, rond = .2) => { const lang = b >= h, m = Math.max(1, Math.round((lang ? b / h : h / b) * n)), s = (lang ? b : h) / m; for (let i = 0; i < m; i++) vlek(c, rond, x + (lang ? i * s : 0) + voeg, y + (lang ? 0 : i * s) + voeg, (lang ? s : b) - voeg * 2, (lang ? h : s) - voeg * 2, kleuren[(t() * kleuren.length) | 0]); };
export const PLEK = {
  kerker: { naam: 'De kerker', jas: '#7a3a2e', grond: '#5d5348',
    vloer: (c, t, u, b, h) => { const s = u * .65; for (let y = 0; y * s < h; y++) for (let x = -1; x * s < b; x++) vlek(c, .12, x * s + (y % 2 ? s / 2 : 0) + u * .015, y * s + u * .015, s - u * .03, s - u * .03, ['#8d8172', '#958877', '#857968', '#9b8e7c'][(t() * 4) | 0]); for (let i = 0; i < b * h / (u * u * 3); i++) { c.strokeStyle = 'rgba(50,42,34,.4)'; c.lineWidth = u * .016; const x = t() * b, y = t() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (t() - .5) * u * .5, y + t() * u * .3); c.lineTo(x + (t() - .5) * u * .8, y + u * .5); c.stroke(); } },
    muur: (c, t, u, x, y, b, h) => { c.fillStyle = '#3b342e'; c.fillRect(x, y, b, h); blokken(c, t, x, y, b, h, .62, ['#b3a795', '#a59985', '#bdb19f', '#998d7b'], u * .014); },
    schuil: (c, t, u) => { c.fillStyle = '#4a2f18'; c.beginPath(); c.arc(0, 0, u * .37, 0, 7); c.fill(); for (let i = -3; i < 4; i++) { c.fillStyle = i % 2 ? '#a5723c' : '#946331'; const w = u * .095, l = Math.sqrt(Math.max(0, .33 * .33 - (i * .095) ** 2)) * u; c.fillRect(i * w - w * .46, -l, w * .92, l * 2); } c.strokeStyle = '#6f6a62'; c.lineWidth = u * .045; c.beginPath(); c.arc(0, 0, u * .345, 0, 7); c.stroke(); } },
  huis: { naam: 'Het landhuis', jas: '#2f4f6b', grond: '#6b4526',
    vloer: (c, t, u, b, h) => { const p = u * .24, l = u * 1.4; for (let y = 0; y * p < h; y++) { let x = -t() * l; while (x < b) { c.fillStyle = ['#b07b48', '#a87241', '#b98551', '#a06b3b'][(t() * 4) | 0]; c.fillRect(x, y * p + .6, l - 1.2, p - 1.2); x += l; } } },
    kamer: (c, u, x, y, b, h) => { const r = (d, k) => { c.fillStyle = k; c.fillRect(x + d * u, y + d * u, b - d * 2 * u, h - d * 2 * u); }; r(.16, '#7c2230'); r(.23, '#d6a94e'); r(.27, '#8f2b3a'); r(.52, '#d6a94e'); r(.55, '#7c2230'); c.fillStyle = '#d6a94e'; c.save(); c.translate(x + b / 2, y + h / 2); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(u * .24, 0, u * .17, u * .055, 0, 0, 7); c.fill(); } c.restore(); },
    muur: (c, t, u, x, y, b, h) => { c.fillStyle = '#4b2c16'; c.fillRect(x, y, b, h); c.fillStyle = '#2f5146'; c.fillRect(x + u * .05, y + u * .05, b - u * .1, h - u * .1); c.fillStyle = '#c99b4a'; const lang = b >= h, n = Math.max(1, Math.round((lang ? b : h) / (u * .33))); for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x + (lang ? (i + .5) * b / n : b / 2), y + (lang ? h / 2 : (i + .5) * h / n), u * .032, 0, 7); c.fill(); } },
    schuil: (c, t, u) => { vlek(c, .08, -u * .39, -u * .32, u * .78, u * .64, '#3d2210'); vlek(c, .06, -u * .35, -u * .28, u * .34, u * .56, '#7d4d28'); vlek(c, .06, u * .01, -u * .28, u * .34, u * .56, '#7d4d28'); c.fillStyle = '#dcb057'; for (const x of [-.055, .055]) { c.beginPath(); c.arc(x * u, u * .02, u * .028, 0, 7); c.fill(); } } },
  steeg: { naam: 'De achterstraten', jas: '#4d5a2f', grond: '#4b4a50',
    vloer: (c, t, u, b, h) => { const s = u * .21; for (let y = 0; y * s < h; y++) for (let x = -1; x * s < b; x++) { c.fillStyle = ['#8b8a92', '#7f7e86', '#97959b', '#75747d'][(t() * 4) | 0]; c.beginPath(); c.ellipse((x + .5 + (y % 2) / 2) * s, (y + .5) * s, s * .46, s * .4, t() * .6, 0, 7); c.fill(); } for (let i = 0; i < b * h / (u * u * 9); i++) { c.fillStyle = 'rgba(150,180,205,.5)'; c.beginPath(); c.ellipse(t() * b, t() * h, u * (.2 + t() * .2), u * .14, t() * 3, 0, 7); c.fill(); } },
    muur: (c, t, u, x, y, b, h) => { c.fillStyle = '#4f2418'; c.fillRect(x, y, b, h); const lang = b >= h, l = lang ? b : h, d = lang ? h : b, n = Math.max(1, Math.round(l / (u * .14))); for (let i = 0; i < n; i++) for (const k of [0, 1]) { c.fillStyle = ['#b4573a', '#a54c31', '#c06343', '#97442c'][(t() * 4) | 0]; const p = i * l / n + 1, q = k * d / 2; c.fillRect(x + (lang ? p : q), y + (lang ? q : p), lang ? l / n - 2 : d / 2 - 1, lang ? d / 2 - 1 : l / n - 2); } c.fillStyle = '#7c3422'; c.fillRect(x + (lang ? 0 : d / 2 - u * .02), y + (lang ? d / 2 - u * .02 : 0), lang ? b : u * .04, lang ? u * .04 : h); },
    schuil: (c, t, u) => { for (const [x, y, s, r] of [[-.13, -.1, .44, .1], [.17, .16, .32, -.24]]) { c.save(); c.translate(x * u, y * u); c.rotate(r); vlek(c, .05, -s * u / 2, -s * u / 2, s * u, s * u, '#5a3b1e'); for (let i = 0; i < 4; i++) vlek(c, .05, -s * u * .45 + i * s * u * .23, -s * u * .45, s * u * .2, s * u * .9, '#b98a50'); c.strokeStyle = '#6d4823'; c.lineWidth = u * .045; c.beginPath(); c.moveTo(-s * u * .42, -s * u * .42); c.lineTo(s * u * .42, s * u * .42); c.stroke(); c.restore(); } } },
  tuin: { naam: 'De heggentuin', jas: '#6b3f63', grond: '#a99c78',
    vloer: (c, t, u, b, h) => { for (let i = 0; i < b * h / (u * u) * 85; i++) { c.fillStyle = ['#c6ba96', '#b5a883', '#d2c7a5', '#9d9070'][(t() * 4) | 0]; c.beginPath(); c.arc(t() * b, t() * h, u * (.018 + t() * .025), 0, 7); c.fill(); } },
    kamer: (c, u, x, y, b, h) => { c.save(); c.translate(x + b / 2, y + h / 2); for (const [r, k] of [[.46, '#8f8a80'], [.4, '#b9b3a6'], [.33, '#5d8fa3'], [.24, '#74a8ba']]) { c.fillStyle = k; c.beginPath(); c.arc(0, 0, r * u, 0, 7); c.fill(); } c.fillStyle = '#c9c3b5'; c.beginPath(); c.arc(0, 0, u * .09, 0, 7); c.fill(); c.restore(); },
    muur: (c, t, u, x, y, b, h) => { c.fillStyle = '#23421f'; c.beginPath(); c.roundRect(x - u * .03, y - u * .03, b + u * .06, h + u * .06, u * .1); c.fill(); for (let i = 0; i < b * h / (u * u) * 120; i++) { c.fillStyle = ['#3f6f33', '#4e8340', '#35602c', '#62964d'][(t() * 4) | 0]; c.beginPath(); c.ellipse(x + t() * b, y + t() * h, u * .055, u * .032, t() * 6, 0, 7); c.fill(); } },
    schuil: (c, t, u) => { for (let i = 0; i < 46; i++) { const a = t() * 7, r = Math.sqrt(t()) * .33 * u; c.fillStyle = ['#4b7a3c', '#5d9049', '#3b6530', '#76a65b'][i < 14 ? 2 : (t() * 4) | 0]; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, u * .1, u * .06, a, 0, 7); c.fill(); } c.fillStyle = '#d98fa8'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + t(), r = (.12 + t() * .16) * u; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, u * .035, 0, 7); c.fill(); } } },
};

/** De plattegrond zoals hij er overdag uitziet. */
function dagPlaat(d, plek, zaad, u, schuil, begin) {
  const T = PLEK[plek], el = document.createElement('canvas'); el.width = Math.ceil(d.breed * u); el.height = Math.ceil(d.hoog * u);
  const c = el.getContext('2d'), t = reeks(`${plek}${zaad}`); c.fillStyle = T.grond; c.fillRect(0, 0, el.width, el.height); T.vloer(c, t, u, el.width, el.height);
  // Alleen een hele kamer krijgt een kleed of een vijver: waar vier vakjes samen open zijn.
  if (T.kamer) for (const [x, y] of d.kamers) if (![...schuil].some(a => { const [sx, sy] = d.xy(a); return sx >= x && sx <= x + 1 && sy >= y && sy <= y + 1; })) T.kamer(c, u, (DIK + x * P) * u, (DIK + y * P) * u, (P + 1) * u, (P + 1) * u);
  // Schaduw aan de voet van een muur, dan de muur zelf.
  const muren = []; for (let y = 0; y <= d.rij; y++) for (let x = 0; x <= d.kol; x++) {
    if (d.paal(x, y)) muren.push([x * P, y * P, DIK, DIK]);
    if (x < d.kol && d.dicht(x, y - 1, x, y)) muren.push([x * P + DIK, y * P, 1, DIK]);
    if (y < d.rij && d.dicht(x - 1, y, x, y)) muren.push([x * P, y * P + DIK, DIK, 1]);
  }
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = u * .22; c.fillStyle = '#000'; for (const m of muren) c.fillRect(...m.map(v => v * u)); c.restore();
  for (const m of muren) T.muur(c, t, u, ...m.map(v => v * u));
  for (const a of schuil) { const [x, y] = d.plek(a); c.save(); c.translate(x * u, y * u); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = u * .1; T.schuil(c, t, u); c.restore(); }
  // Waar je binnenkwam: een open luik.
  const [x, y] = d.plek(begin); c.save(); c.translate(x * u, y * u); vlek(c, .06, -u * .3, -u * .3, u * .6, u * .6, '#4a3019'); vlek(c, .04, -u * .24, -u * .24, u * .48, u * .48, '#0b0907'); c.strokeStyle = '#8c6236'; c.lineWidth = u * .04; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-u * .13, (-.14 + i * .14) * u); c.lineTo(u * .13, (-.14 + i * .14) * u); c.stroke(); } c.restore();
  return el;
}

// ── De figuren, van bovenaf ──────────────────────────────────────────────────
function sluiper(c, u, o, t, { weg = 0, S = GEWOON } = {}) {
  c.save(); c.translate(o.x * u, o.y * u); c.rotate(o.hoek); c.scale(u, u); c.globalAlpha *= (1 - weg) * (S.ijl || 1);
  const gang = o.loopt ? Math.sin(t * 13) : 0, w = Math.sin(t * (o.loopt ? 9 : 2.2)) * (o.loopt ? .05 : .02);
  c.fillStyle = '#0c0a12'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(.03 + k * gang * .1, k * .09, .09, .045, 0, 0, 7); c.fill(); }
  // De mantel sleept in drie punten achter hem aan.
  c.fillStyle = S.mantel; c.strokeStyle = S.rand; c.lineWidth = .02; c.lineJoin = 'round'; c.beginPath(); c.moveTo(.1, -.2); c.quadraticCurveTo(-.08, -.31, -.24, -.24 + w); c.lineTo(-.4, -.2 + w * 2); c.quadraticCurveTo(-.33, -.1 + w, -.46, w * 2.4); c.quadraticCurveTo(-.33, .1 + w, -.4, .2 + w * 2); c.lineTo(-.24, .24 + w); c.quadraticCurveTo(-.08, .31, .1, .2); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(8,5,14,.6)'; c.beginPath(); for (const k of [-.13, 0, .13]) { c.moveTo(-.1, k * .8); c.lineTo(-.34, k * 1.2 + w * 1.6); } c.stroke();
  S.extra?.(c, t);
  // Twee handen vooruit, zijn wapen in de rechter.
  wapen(c, S.wapen, t);
  c.fillStyle = '#c69a6c'; for (const [x, y] of [[.2, .175], [.19, -.18]]) { c.beginPath(); c.arc(x, y, .045, 0, 7); c.fill(); }
  // Een hoed, of een ronde kap met het gezicht in de schaduw.
  if (hoofd(c, S, t)) { c.restore(); return; }
  c.fillStyle = S.kap; c.strokeStyle = S.kapRand; c.lineWidth = .02; c.beginPath(); c.arc(.01, 0, .155, 0, 7); c.fill(); c.stroke(); c.fillStyle = S.mantel; c.beginPath(); c.moveTo(-.13, -.07); c.quadraticCurveTo(-.24, 0, -.13, .07); c.fill();
  c.fillStyle = '#0b0810'; c.beginPath(); c.ellipse(.085, 0, .055, .1, 0, 0, 7); c.fill(); c.restore();
}
function bewaker(c, u, o, t, { jas = '#7a3a2e', val = 0 } = {}) {
  c.save(); c.translate(o.x * u, o.y * u); c.rotate(o.hoek + val * .8); c.scale(u, u); const gang = o.pad?.length && !val ? Math.sin(t * 6.6) : 0;
  c.strokeStyle = '#1b120a'; c.lineWidth = .025; c.fillStyle = '#241a12';
  if (val) { c.scale(1 + val * .15, 1); c.fillStyle = '#241a12'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(-.38 * val, k * .1, .16, .06, k * .15, 0, 7); c.fill(); } c.fillStyle = jas; c.beginPath(); c.ellipse(-.16 * val, 0, .16 + .12 * val, .2, 0, 0, 7); c.fill(); c.stroke(); }
  else for (const k of [-1, 1]) { c.beginPath(); c.ellipse(.03 + k * gang * .11, k * .1, .1, .055, 0, 0, 7); c.fill(); }
  // Hellebaard rechts, lantaarn links.
  c.save(); if (val) { c.translate(.1, .25); c.rotate(val * 1.2); c.translate(-.1, -.25); } c.strokeStyle = '#6b4826'; c.lineWidth = .04; c.beginPath(); c.moveTo(-.32, .27); c.lineTo(.44, .25); c.stroke(); c.fillStyle = '#cfd6dc'; c.beginPath(); c.moveTo(.42, .2); c.lineTo(.64, .25); c.lineTo(.42, .3); c.closePath(); c.fill(); c.beginPath(); c.moveTo(.36, .25); c.quadraticCurveTo(.4, .4, .3, .42); c.quadraticCurveTo(.26, .33, .28, .25); c.fill(); c.restore();
  c.strokeStyle = '#1b120a'; c.lineWidth = .025; c.fillStyle = jas; c.beginPath(); c.ellipse(0, 0, .15, .28, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#d2a06f'; for (const [x, y] of [[.2, -.2], [.17, .24]]) { c.beginPath(); c.arc(x, y, .05, 0, 7); c.fill(); }
  c.fillStyle = val ? '#7c6a48' : '#ffd98a'; c.strokeStyle = '#5a4012'; c.beginPath(); c.rect(.24, -.27, .11, .11); c.fill(); c.stroke();
  c.fillStyle = '#a9b2ba'; c.strokeStyle = '#2b2f33'; c.beginPath(); c.arc(0, 0, .155, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#c7ced4'; c.beginPath(); c.arc(-.02, -.03, .09, 0, 7); c.fill(); c.strokeStyle = jas; c.lineWidth = .05; c.beginPath(); c.moveTo(.1, 0); c.lineTo(-.15, 0); c.stroke(); c.restore();
}

// ── Het veld ─────────────────────────────────────────────────────────────────
/** Tekent een stand van het spel: het donker, het licht dat eruit gehaald wordt, en wie erin loopt. */
export function maakVeld(doek) {
  const ctx = doek.getContext('2d'), masker = document.createElement('canvas'), mc = masker.getContext('2d');
  let S = null, plek = 'kerker', zaad = 1, dag = null, nacht = null, maat = '', u = 1, ox = 0, oy = 0, zien = 0, ringen = [], rook = [], wie = GEWOON, sporen = [], gelegd = 0;
  const past = () => {
    const r = doek.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1), b = Math.round(r.width * dp), h = Math.round(r.height * dp); if (!b || !h || !S) return false;
    if (maat !== `${b}x${h}|${plek}|${zaad}`) {
      maat = `${b}x${h}|${plek}|${zaad}`; doek.width = b; doek.height = h; u = Math.min(b / (S.d.breed + .3), h / (S.d.hoog + .3)); ox = (b - S.d.breed * u) / 2; oy = (h - S.d.hoog * u) / 2;
      dag = dagPlaat(S.d, plek, zaad, u, S.schuil, S.begin); masker.width = dag.width; masker.height = dag.height;
      nacht = document.createElement('canvas'); nacht.width = dag.width; nacht.height = dag.height; const n = nacht.getContext('2d'); n.drawImage(dag, 0, 0); n.globalCompositeOperation = 'saturation'; n.globalAlpha = .75; n.fillStyle = '#777'; n.fillRect(0, 0, dag.width, dag.height); n.globalAlpha = 1; n.globalCompositeOperation = 'multiply'; n.fillStyle = '#414c78'; n.fillRect(0, 0, dag.width, dag.height);
    } return true;
  };
  // Wat er vanaf hier te zien is. De stralen gaan iets door in de muur, zodat ook de steen licht vangt.
  const vorm = (c, x, y, van, tot, ver, n) => { c.beginPath(); if (tot - van < 6.2) c.moveTo(x * u, y * u); for (let i = 0; i <= n; i++) { const h = van + (tot - van) * i / n, l = straal(S.d, x, y, h, ver) + .17; c.lineTo((x + Math.cos(h) * l) * u, (y + Math.sin(h) * l) * u); } c.closePath(); };
  const kegel = (c) => vorm(c, S.wacht.x, S.wacht.y, S.wacht.hoek - HALF, S.wacht.hoek + HALF, VER, 64);
  const verloop = (c, x, y, r, trap) => { const g = c.createRadialGradient(x * u, y * u, 0, x * u, y * u, r * u); trap.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  function teken(tijd, dt = .016) {
    if (!past()) return; const t = tijd / 1000, { ik, wacht: w } = S, af = Math.hypot(ik.x - w.x, ik.y - w.y), weg = S.weg || 0, flakker = rustig() ? 1 : .94 + .06 * Math.sin(t * 9) * Math.sin(t * 5.3);
    // Zie je hem? Hem zelf, of zijn licht dat om de hoek valt.
    const punt = straal(S.d, w.x, w.y, w.hoek, VER) * .6, kan = S.alles || S.klaar || S.alarm > .1 || (af < 5.4 && ziet(S.d, [ik.x, ik.y], [w.x, w.y])) || [.5, 1].some(k => { const q = [w.x + Math.cos(w.hoek) * punt * k, w.y + Math.sin(w.hoek) * punt * k]; return Math.hypot(q[0] - ik.x, q[1] - ik.y) < 4.2 && ziet(S.d, [ik.x, ik.y], q); });
    zien += ((kan ? 1 : 0) - zien) * Math.min(1, dt * 7); if (S.alles) zien = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#070a14'; ctx.fillRect(0, 0, doek.width, doek.height); ctx.translate(ox, oy); ctx.drawImage(nacht, 0, 0);
    // Het licht is een masker over de dagplaat.
    mc.globalCompositeOperation = 'source-over'; mc.globalAlpha = 1; mc.clearRect(0, 0, masker.width, masker.height);
    vorm(mc, ik.x, ik.y, 0, Math.PI * 2, 3.1, 110); mc.fillStyle = verloop(mc, ik.x, ik.y, 3.2, [[0, 'rgba(0,0,0,.6)'], [.45, 'rgba(0,0,0,.36)'], [1, 'rgba(0,0,0,0)']]); mc.fill();
    if (zien > .02) { mc.globalAlpha = zien * flakker * (1 - weg); kegel(mc); mc.fillStyle = verloop(mc, w.x, w.y, VER + .2, [[0, 'rgba(0,0,0,1)'], [.7, 'rgba(0,0,0,.85)'], [1, 'rgba(0,0,0,.5)']]); mc.fill(); vorm(mc, w.x, w.y, 0, Math.PI * 2, .9, 50); mc.fillStyle = verloop(mc, w.x, w.y, .95, [[0, 'rgba(0,0,0,.9)'], [1, 'rgba(0,0,0,0)']]); mc.fill(); }
    mc.globalAlpha = 1; mc.globalCompositeOperation = 'source-in'; mc.drawImage(dag, 0, 0); ctx.drawImage(masker, 0, 0);
    if (zien > .02) { const rood = zacht(S.alarm), k = (a) => `rgba(255,${Math.round(196 - 130 * rood)},${Math.round(92 - 50 * rood)},${a})`; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = zien * flakker * (1 - weg); kegel(ctx); ctx.fillStyle = verloop(ctx, w.x, w.y, VER + .2, [[0, k(.42)], [.6, k(.2)], [1, k(.1)]]); ctx.fill(); ctx.restore(); ctx.save(); ctx.globalAlpha = zien * .5 * (1 - weg); ctx.strokeStyle = k(.8); ctx.lineWidth = u * .02; ctx.setLineDash([u * .07, u * .09]); kegel(ctx); ctx.stroke(); ctx.restore(); }
    // Voetstappen hoor je door de muren heen.
    ringen = ringen.filter(r => tijd - r.van < 1100); for (const r of ringen) { const f = (tijd - r.van) / 1100; ctx.save(); ctx.globalAlpha = (1 - f) * .75 * (1 - zien * .75); ctx.strokeStyle = '#ffd99a'; ctx.lineWidth = u * .035; for (const k of [0, .22]) if (f > k) { ctx.beginPath(); ctx.arc(r.x * u, r.y * u, (f - k) * .95 * u, 0, 7); ctx.stroke(); } ctx.restore(); }
    if (S.pad?.length) { ctx.save(); ctx.fillStyle = 'rgba(190,178,235,.75)'; S.pad.forEach((a, i) => { const [x, y] = S.d.plek(a), eind = i === S.pad.length - 1; ctx.beginPath(); ctx.arc(x * u, y * u, u * (eind ? .11 : .045), 0, 7); ctx.fill(); if (eind) { ctx.strokeStyle = 'rgba(190,178,235,.6)'; ctx.lineWidth = u * .025; ctx.beginPath(); ctx.arc(x * u, y * u, u * (.2 + (rustig() ? 0 : .03 * Math.sin(t * 6))), 0, 7); ctx.stroke(); } }); ctx.restore(); }
    if (zien > .02) { ctx.save(); ctx.globalAlpha = zien; bewaker(ctx, u, w, t, { jas: PLEK[plek].jas, val: S.val || 0 }); ctx.restore(); }
    // Wat hij onderweg laat liggen.
    if (wie.spoor && ik.loopt && !rustig() && tijd - gelegd > 170) { gelegd = tijd; sporen.push({ x: ik.x - Math.cos(ik.hoek) * .3 + (Math.random() - .5) * .2, y: ik.y - Math.sin(ik.hoek) * .3 + (Math.random() - .5) * .2, van: tijd, h: wie.spoor === 'stap' ? ik.hoek : Math.random() * 6 }); }
    sporen = sporen.filter(p => tijd - p.van < 1900); for (const p of sporen) { ctx.save(); ctx.translate(p.x * u, p.y * u); ctx.scale(u, u); spoor(ctx, wie.spoor, (tijd - p.van) / 1900, p.h); ctx.restore(); }
    const weggedoken = S.verstopt?.(); ctx.save(); if (weggedoken) ctx.globalAlpha = .38; if (S.foetsie !== 1) sluiper(ctx, u, ik, rustig() ? 0 : t, { weg: S.foetsie || 0, S: wie }); ctx.restore();
    if (weggedoken) { ctx.save(); ctx.strokeStyle = 'rgba(190,178,235,.9)'; ctx.lineWidth = u * .03; ctx.setLineDash([u * .09, u * .08]); ctx.beginPath(); ctx.arc(ik.x * u, ik.y * u, u * .43, 0, 7); ctx.stroke(); ctx.restore(); }
    rook = rook.filter(r => tijd - r.van < r.ms); for (const r of rook) { const f = (tijd - r.van) / r.ms; ctx.save(); ctx.globalAlpha = (1 - f) * .62; ctx.fillStyle = r.kleur; ctx.beginPath(); ctx.arc((r.x + r.dx * f) * u, (r.y + r.dy * f) * u, r.r * (.4 + f) * u, 0, 7); ctx.fill(); ctx.restore(); }
    // De haal van de dolk.
    if (S.haal > 0 && S.haal < 1) { const f = S.haal, h = Math.atan2(w.y - ik.y, w.x - ik.x), v = knip(f * 3), uit = 1 - zacht((f - .35) / .65); ctx.save(); ctx.translate(w.x * u, w.y * u); ctx.rotate(h + .75); ctx.globalAlpha = uit; const l = u * 1.5; ctx.fillStyle = '#fff'; ctx.shadowColor = wie.haal; ctx.shadowBlur = u * .35; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(-l + l * v, -u * .13, -l + 2 * l * v, 0); ctx.quadraticCurveTo(-l + l * v, u * .07, -l, 0); ctx.fill(); ctx.restore(); }
    // Wat hij ervan denkt.
    if (S.alarm > .06 && !S.val) { const vol = S.alarm >= 1, x = w.x * u, y = (w.y - .72) * u, r = u * .27; ctx.save(); ctx.fillStyle = '#17121c'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = vol ? '#ff5a45' : '#ffc65e'; ctx.lineWidth = u * .06; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * S.alarm); ctx.stroke(); ctx.fillStyle = ctx.strokeStyle; ctx.font = `700 ${Math.round(u * .4)}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(vol ? '!' : '?', x, y + u * .02); ctx.restore(); }
  }
  return {
    /** Welke subclass er sluipt. */
    wie(sub) { const n = sluier(sub); if (n.re !== wie.re) sporen = []; wie = n; },
    zet(stand, p, z) { S = stand; plek = PLEK[p] ? p : 'kerker'; zaad = z; zien = 0; ringen = []; rook = []; sporen = []; maat = ''; }, teken,
    ring() { ringen.push({ x: S.wacht.x, y: S.wacht.y, van: performance.now() }); },
    rook(x, y) { if (rustig()) return; for (let i = 0; i < 16; i++) { const a = i * .9, r = .2 + (i % 5) * .11; rook.push({ x, y, dx: Math.cos(a) * r, dy: Math.sin(a) * r, r: .2 + (i % 4) * .05, ms: 600 + (i % 5) * 110, van: performance.now(), kleur: i % 2 ? '#8d86a8' : '#5f587a' }); } },
    /** Welk vakje ligt er onder de vinger? */
    cel(e) { const r = doek.getBoundingClientRect(), k = doek.width / r.width, x = vak(((e.clientX - r.left) * k - ox) / u), y = vak(((e.clientY - r.top) * k - oy) / u); return x >= 0 && y >= 0 && x < S.d.kol && y < S.d.rij ? S.d.i(x, y) : -1; },
  };
}

/** Zoveel vakjes dat ze op dit scherm nog met een vinger te raken zijn. */
export function maten(b, h) {
  const n = Math.max(44, Math.min(74, Math.sqrt(b * h / 58))); return [Math.max(5, Math.min(11, Math.floor((b / n - DIK) / P))), Math.max(4, Math.min(9, Math.floor((h / n - DIK) / P)))];
}

// ── Het scherm ───────────────────────────────────────────────────────────────
let _h = null, _veld = null, _spel = null, _plek = '', _zaad = 0, _raf = 0, _laatst = 0, _hart = 0, _bezig = false, _trucs = [], _doel = '', _toets = null;
const rogue = () => _h?.kracht()?.klassen.find(k => k.id === 'rogue'), actie = () => rogue()?.acties.find(a => a.sluip);
const aan = () => $('sd-overlay')?.classList.contains('sb-open');

function _bouw() {
  if ($('sd-overlay')) return;
  const el = document.createElement('div'); el.id = 'sd-overlay'; el.className = 'sb-overlay sd-overlay';
  el.innerHTML = `
    <div class="sb-balk"><button class="sb-balk-knop" id="sd-anders">${ic('refresh-cw')} Andere plek</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="sd-geluid"></button>${window._helpBtn?.('schaduwpad') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="sd-dicht" title="Sluiten" aria-label="Sluit het schaduwpad">${ic('x')}</button></span></div>
    <div class="sd-tafel">
      <div class="sd-beeld"><canvas id="sd-doek" tabindex="0" role="application" aria-label="Sluip met een tik, een sleep of de pijltjestoetsen"></canvas>
        <div class="sd-regel" id="sd-regel" aria-live="polite"></div><div class="sd-uitslag" id="sd-uitslag" aria-live="polite"></div></div>
      <div class="sd-brief" id="sd-brief"></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f), doek = $('sd-doek'); _veld = maakVeld(doek);
  op('sd-dicht', sluit); op('sd-anders', () => { if (!_bezig) _nieuw(); }); op('sd-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('kist'); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => { if (e.target === el) return sluit(); const k = e.target.closest('[data-sd]'); if (!k || _bezig) return; ({ truc: () => _truc(k.dataset.w), doel: () => { _doel = _doel === k.dataset.w ? '' : k.dataset.w; _tekenBrief(); }, meteen: () => _sla(false) })[k.dataset.sd]?.(); });
  // Vasthouden en slepen mag: hij loopt achter je vinger aan.
  let vast = false; const ga = (e) => { if (_bezig) return; const a = _veld.cel(e); if (a >= 0) _spel.naar(a); };
  doek.addEventListener('pointerdown', (e) => { e.preventDefault(); doek.focus({ preventScroll: true }); vast = true; try { doek.setPointerCapture(e.pointerId); } catch { /* een muis zonder knop */ } ga(e); });
  doek.addEventListener('pointermove', (e) => { if (vast) ga(e); }); for (const s of ['pointerup', 'pointercancel']) doek.addEventListener(s, () => { vast = false; });
  const PIJL = { ArrowUp: [0, -1], w: [0, -1], ArrowRight: [1, 0], d: [1, 0], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0] };
  document.addEventListener('keydown', (e) => {
    if (!aan() || $('modal-overlay')?.classList.contains('active')) return; if (e.key === 'Escape') return sluit();
    const p = PIJL[e.key]; if (p && !e.target.closest?.('input, select, textarea')) { e.preventDefault(); _toets = p; }
  });
  document.addEventListener('keyup', (e) => { if (PIJL[e.key] === _toets) _toets = null; });
}
function _tekenGeluid() { const k = $('sd-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit'; k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t); }
let _regelTot = 0;
// Een regel onderaan ligt over het veld heen, dus hij gaat vanzelf weg, en sneller als je loopt.
const _zeg = (t) => { _regelTot = t ? performance.now() + 4200 : 0; const el = $('sd-regel'); if (t) { el.textContent = t; el.classList.toggle('is-boven', _spel.d.plek(_spel.begin)[1] > _spel.d.hoog / 2); } el.classList.toggle('is-aan', !!t); };

// Een d6 met ogen; ingeleverd is hij leeg, met een streep erdoor.
const OGEN = [[7, 7], [17, 7], [7, 12], [17, 12], [7, 17], [17, 17]];
const steen = (weg) => `<svg class="sd-steen${weg ? ' is-weg' : ''}" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4"/>${weg ? '<path d="M5 19 19 5"/>' : OGEN.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9"/>`).join('')}</svg>`;
function _tekenBrief() {
  const a = actie(), q = a?.sluip, el = $('sd-brief'), y = el.scrollTop; if (!q) return;
  _trucs = _trucs.filter(id => q.trucs.some(t => t.id === id)); const vijanden = _h.kracht().vijanden || []; if (!vijanden.some(v => v.id === _doel)) _doel = '';
  const weg = q.trucs.filter(t => _trucs.includes(t.id)).reduce((s, t) => s + t.kost, 0), over = q.dobbels - weg;
  el.innerHTML = `<h1>${esc(a.label)} <b>${over}d6</b></h1>
    <p class="sd-stenen" aria-hidden="true">${Array.from({ length: q.dobbels }, (_, i) => steen(i >= over)).join('')}</p>
    <button class="sd-knop" data-sd="meteen">${ic('stiletto')} Meteen toeslaan</button>
    ${vijanden.length ? `<div class="sd-doelen"><h2>Op wie?</h2>${vijanden.map(v => `<button data-sd="doel" data-w="${esc(v.id)}" aria-pressed="${v.id === _doel}">${esc(v.naam)}</button>`).join('')}</div>` : ''}
    ${q.trucs.length ? `<div class="sd-trucs"><h2>Cunning Strike</h2>${q.trucs.map(t => { const is = _trucs.includes(t.id), kan = is || (t.kost <= over + (q.hooguit === 1 ? weg : 0)); return `<button class="sd-truc" data-sd="truc" data-w="${t.id}" aria-pressed="${is}"${kan ? '' : ' disabled'}><b>${esc(t.naam)}</b><i>${t.kost}d6</i>${is ? `<span>${esc(t.tekst)}</span>${t.save ? `<em>${esc(t.save)} save DC ${q.dc}</em>` : ''}` : ''}</button>`; }).join('')}</div>` : ''}
    <div class="sd-tekst">${q.tekst.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    ${SRD}`;
  el.scrollTop = y; window.glossary?.applyDom?.(el.querySelector('.sd-tekst'));
}
function _truc(id) {
  const q = actie().sluip; if (_trucs.includes(id)) _trucs = _trucs.filter(t => t !== id); else _trucs = [..._trucs, id].slice(-q.hooguit);
  // Paste er een tweede bij, maar kosten ze samen te veel, dan gaat de oudste eruit.
  const kost = () => _trucs.reduce((s, t) => s + q.trucs.find(x => x.id === t).kost, 0); while (kost() > q.dobbels) _trucs.shift(); klank('kist'); _tekenBrief();
}

function _nieuw() {
  const r = $('sd-doek').getBoundingClientRect(), [k, h] = maten(r.width || 640, r.height || 440), al = Object.keys(PLEK).filter(p => p !== _plek);
  _plek = al[(Math.random() * al.length) | 0]; _zaad = 1 + ((Math.random() * 2 ** 30) | 0); _spel = maakSpel(_zaad, k, h); _spel.maat = `${k}x${h}`; _veld.wie(rogue().pad); _veld.zet(_spel, _plek, _zaad); $('sd-uitslag').className = 'sd-uitslag'; _zeg(`${PLEK[_plek].naam}. Luister waar hij loopt, en kom van achteren.`); klank('open'); $('sd-doek').focus({ preventScroll: true });
}
function _lus(tijd) {
  _raf = 0; if (!aan()) return; const dt = Math.min(.05, (tijd - _laatst) / 1000 || 0); _laatst = tijd;
  // Een venster met uitleg eroverheen zet de tijd stil.
  if (!_bezig && !$('modal-overlay')?.classList.contains('active')) {
    if (_toets) { const [x, y] = _spel.d.xy(_spel.cel(_spel.ik)), [a, b] = [x + _toets[0], y + _toets[1]]; if (_spel.pad.length < 2 && !_spel.d.dicht(x, y, a, b)) _spel.naar(_spel.d.i(a, b)); }
    const was = _spel.verstopt(), uit = _spel.stap(dt), w = _spel.wacht, af = Math.hypot(w.x - _spel.ik.x, w.y - _spel.ik.y);
    if (!was && _spel.verstopt()) klank('kist'); if (_regelTot && (tijd > _regelTot || (_spel.ik.loopt && tijd > _regelTot - 3200))) _zeg('');
    if (uit === 'stap') { _veld.ring(); klank('stap', { dicht: knip(1 - af / 9) }); }
    if (uit === 'merkt') klank('merkt'); if (af < 2.6 && tijd - _hart > 760) { _hart = tijd; klank('hart'); }
    if (uit === 'gezien') _gezien(); if (uit === 'raak') _sla(true);
  }
  _veld.teken(tijd, dt); _raf = requestAnimationFrame(_lus);
}
const _loop = (ms, f) => new Promise(ok => { const van = performance.now(), n = () => { const t = knip((performance.now() - van) / (rustig() ? 1 : ms)); f(t); if (t < 1 && aan()) setTimeout(n, 16); else ok(); }; n(); });
async function _gezien() {
  const S = _spel; _bezig = true; S.pad = []; klank('gezien'); _zeg('Gezien! Je verdwijnt in de rook en probeert het opnieuw.'); _veld.rook(S.ik.x, S.ik.y);
  await _loop(420, t => { S.foetsie = t; }); await wacht(rustig() ? 500 : 750); S.opnieuw(); S.foetsie = 0; _veld.rook(S.ik.x, S.ik.y); _bezig = false;
}
// Raak, of je sloeg het sluipen over. Nu pas gaat het verzoek de deur uit.
async function _sla(gesluipt) {
  const S = _spel, a = actie(); if (_bezig || !a) return; _bezig = true; _zeg(''); S.pad = [];
  try {
    _h.eigenKlik?.(); const vraag = api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'rogue', actie: a.id, trucs: _trucs, doel: _doel, plek: _plek, zaad: _zaad }).catch(e => { window._showToast?.(e?.message || 'Dat lukte niet'); return null; });
    if (gesluipt) { klank('raak'); const { ik, wacht: w } = S, x = ik.x, y = ik.y, h = Math.atan2(w.y - y, w.x - x); ik.hoek = h; S.alarm = 0; await _loop(760, t => { const k = zacht(t * 4) * (1 - zacht((t - .3) * 2)); ik.x = x + Math.cos(h) * k * .34; ik.y = y + Math.sin(h) * k * .34; S.haal = t; S.val = zacht((t - .3) * 2.2); S.weg = zacht((t - .3) * 2); }); }
    const r = await vraag; if (!r) { S.opnieuw(); Object.assign(S, { val: 0, weg: 0, haal: 0 }); return; }
    await _h.ververs(); const u = r.uitkomst; if (!aan()) { window._showToast?.(`${ic('stiletto')} ${esc(u.tekst)}`); return; }
    const b = $('sd-doek').getBoundingClientRect(), toonIt = () => _uitslag(u);
    if (!u.worpen?.length || !window._dobbel3d?.gooi({ worp: u.worpen.map(waarde => ({ zijden: 6, waarde })), bak: { left: b.left, top: b.top, width: b.width, height: b.height * .8 }, klaar: toonIt })) toonIt();
    await wacht(rustig() ? 600 : u.worpen?.length ? 4300 : 2300); _trucs = [];
  } finally { _bezig = false; if (aan()) { _tekenBrief(); _nieuw(); } }
}
function _uitslag(u) { const el = $('sd-uitslag'); el.innerHTML = `<b>Sneak Attack</b><strong>${u.getal}</strong><span>${esc(String(u.tekst).replace(/^\d+ · /, ''))}</span>`; el.className = 'sd-uitslag'; void el.offsetWidth; el.classList.add('is-aan'); }

/** Het zegel op het blad: een oog dat je mijdt. */
export const zegel = () => '<svg class="sd-zegel" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#10142a"/><path d="M24 40 6 11a23 23 0 0 1 36 0z" fill="#f2b84e" opacity=".85"/><path d="M24 44c-7-1-10-6-9-12 1-5 4-8 9-10 5 2 8 5 9 10 1 6-2 11-9 12z" fill="#3b3156" stroke="#a897d6" stroke-width="1.4"/><ellipse cx="24" cy="33" rx="4.6" ry="5.4" fill="#0b0810"/></svg>';

// ── Op het tafelscherm ───────────────────────────────────────────────────────
/** Een lange weg met zo weinig mogelijk bochten aan het eind: daar gebeurt het. */
export function route(d) { let best = [0]; for (let a = 0; a < d.n; a++) for (let b = 0; b < d.n; b += 3) { const p = d.pad(a, b); if (p && p.length > best.length) best = p; } return best.slice(0, 8); }
export function langs(d, p, s) { s = Math.max(0, Math.min(p.length - 1.001, s)); const i = s | 0, [x, y] = d.plek(p[i]), [a, b] = d.plek(p[i + 1]); return { x: x + (a - x) * (s - i), y: y + (b - y) * (s - i), hoek: Math.atan2(b - y, a - x) }; }
export async function moment(d) {
  document.getElementById('kk-moment')?.remove(); const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment sd-moment';
  el.innerHTML = `<canvas></canvas><div class="sd-moment-tekst"><b>${esc(d.woord)}</b><strong>${esc(d.getal)}</strong><span>${esc(d.naam)}${d.doelNaam ? ` tegen ${esc(d.doelNaam)}` : ''} · ${esc(String(d.tekst || '').replace(/^\d+ · /, ''))}</span></div>`;
  document.body.append(el); void el.offsetWidth; el.classList.add('is-aan');
  const doek = el.querySelector('canvas'), [k, h] = innerWidth > innerHeight ? [8, 5] : [5, 7], dh = maakDoolhof(d.sluip.zaad, k, h), p = route(dh), veld = maakVeld(doek), eind = p.length - 1.4;
  const S = { d: dh, begin: p[0], schuil: new Set(), ik: {}, wacht: {}, pad: [], alarm: 0, alles: true }; const kijk = { ik: null, w: null };
  veld.wie(d.pad); veld.zet(S, d.sluip.plek, d.sluip.zaad); let stappen = 0, raak = false; const van = performance.now(), duur = rustig() ? 1 : 4200;
  await new Promise(ok => { const n = () => {
    const t = (performance.now() - van) / duur, f = knip(t), w = langs(dh, p, 1.9 + (eind - 1.9) * f), i = langs(dh, p, f * f * (eind - .62) + (1 - f) * .02), na = knip((t - 1) * 3.4);
    kijk.w = kijk.w == null ? w.hoek : kijk.w + verschil(kijk.w, w.hoek) * .14; kijk.ik = kijk.ik == null ? i.hoek : kijk.ik + verschil(kijk.ik, i.hoek) * .2;
    Object.assign(S.wacht, w, { hoek: kijk.w, pad: f < 1 ? [1] : [] }); const duw = zacht(na * 4) * (1 - zacht((na - .3) * 2)) * .34; Object.assign(S.ik, { x: i.x + Math.cos(i.hoek) * duw, y: i.y + Math.sin(i.hoek) * duw, hoek: kijk.ik, loopt: f < 1 });
    S.haal = na; S.val = zacht((na - .3) * 2.2); S.weg = S.val * .75;
    if (f < 1 && t * 8 > stappen) { stappen++; veld.ring(); klank('stap', { dicht: f }); } if (f === 1 && !raak) { raak = true; klank('raak'); setTimeout(ok, rustig() ? 0 : 900); }
    veld.teken(performance.now()); if (el.isConnected) requestAnimationFrame(n);
  }; n(); });
  el.classList.add('is-vol'); await wacht(4200); el.classList.add('is-weg'); await wacht(900); el.remove();
}

export function openen(h) {
  _h = h; if (!actie()) return; _bouw(); wek(); _tekenGeluid(); _trucs = []; _doel = ''; _bezig = false; _toets = null; const ov = $('sd-overlay'); ov.style.display = ''; _tekenBrief(); $('sd-brief').scrollTop = 0; _nieuw(); void ov.offsetWidth;
  ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open'); _laatst = performance.now(); cancelAnimationFrame(_raf); _raf = requestAnimationFrame(_lus);
}
export function sluit() { const ov = $('sd-overlay'); if (!ov) return; ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open'); cancelAnimationFrame(_raf); setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 520); }
/** Er kwam een nieuwe stand binnen (een vijand erbij, een level): alleen de brief verandert, het spel loopt door. */
export function bijgewerkt() { if (!aan() || _bezig) return; if (!actie()) return sluit(); _veld.wie(rogue().pad); _tekenBrief(); }
/** Het lopende spel, zodat een toets het zelf kan spelen. */
export const stand = () => _spel;
