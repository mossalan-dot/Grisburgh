// De aanloop van een Druid: loop mee in de pas van het dier, en je eigen blote
// voeten worden onderweg zijn poten. De maat staat in looppas.js, de afdrukken in
// sporen.js. Hier staan de grond, het spoor, de klank en het scherm.
import { AFDRUK, soortVan } from './sporen.js?v=5';
import { reeks } from './sigil.js?v=4';
import { maakLoop } from './looppas.js?v=2';
import { speel, toon, vlaag, wek } from './werkbank-klank.js?v=6';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n) => window.icon?.(n) || '', TAU = Math.PI * 2, klem = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// Een blote rechtervoet, in hetzelfde vak als de poten.
const VOET = '<path d="M-4-6C2-9 9-6 8 1 7 6 5 8 5 12 5 18-5 19-6 12-7 6-8-3-4-6Z"/><ellipse cx="-5.500" cy="-12" rx="3.200" ry="4"/><ellipse cx="-.500" cy="-14" rx="2" ry="2.700"/><ellipse cx="3.500" cy="-13" rx="1.800" ry="2.400"/><ellipse cx="6.800" cy="-11" rx="1.600" ry="2.100"/><ellipse cx="9.300" cy="-8" rx="1.400" ry="1.800"/>';

// ── De grond ── per gebied een kleur, de inkt van een afdruk, en wat er ligt.
export const GROND = {
  arctic:     { vloer: '#dbe6ee', diep: '#4d6b86', wat: 'sneeuw' },
  coastal:    { vloer: '#cfb88e', diep: '#5a4428', wat: 'schelp' },
  desert:     { vloer: '#dcb67a', diep: '#6b4318', wat: 'ribbel' },
  forest:     { vloer: '#6a5b38', diep: '#1d1407', wat: 'blad' },
  grassland:  { vloer: '#84904a', diep: '#26300c', wat: 'gras' },
  hill:       { vloer: '#8a8f58', diep: '#2a3010', wat: 'gras' },
  mountain:   { vloer: '#94918e', diep: '#2c2a2c', wat: 'steen' },
  swamp:      { vloer: '#5e6240', diep: '#14180a', wat: 'plas' },
  underdark:  { vloer: '#574a6c', diep: '#120a1e', wat: 'zwam' },
  underwater: { vloer: '#6b9c9c', diep: '#0c2c38', wat: 'ribbel' },
  urban:      { vloer: '#958a7a', diep: '#2a221a', wat: 'kei' },
};
const T = 1024;
/** Een stuk grond dat naadloos onder zichzelf past. */
function maakGrond(omg) {
  const g = GROND[omg] || GROND.forest, c = document.createElement('canvas'); c.width = c.height = T; let x = c.getContext('2d'); const los = reeks(`grond ${omg}`);
  x.fillStyle = g.vloer; x.fillRect(0, 0, T, T);
  // Wat over een rand steekt komt aan de overkant terug.
  const leg = (X, Y, f) => { for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) if (Math.abs(X + dx - T / 2) < T / 2 + 270 && Math.abs(Y + dy - T / 2) < T / 2 + 270) { x.save(); x.translate(X + dx, Y + dy); f(); x.restore(); } };
  const vlek = (X, Y, r, kleur, a) => leg(X, Y, () => { const q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, kleur); q.addColorStop(1, `${kleur}00`); x.globalAlpha = a; x.fillStyle = q; x.fillRect(-r, -r, 2 * r, 2 * r); });
  for (let i = 0; i < 34; i++) vlek(los() * T, los() * T, 70 + los() * 190, i % 2 ? '#ffffff' : g.diep, .05 + los() * .12);
  for (let i = 0; i < 1500; i++) { x.globalAlpha = .06 + los() * .2; x.fillStyle = los() < .5 ? g.diep : '#ffffff'; const s = .6 + los() * 2.2; x.fillRect(los() * T, los() * T, s, s); }
  const K = {
    sneeuw: [40, () => { x.globalAlpha = .5; x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 30 + los() * 60, 3.4, 5.6); x.stroke(); x.globalAlpha = .16; x.strokeStyle = g.diep; x.lineWidth = 5; x.beginPath(); x.arc(0, 7, 34 + los() * 50, 3.5, 5.5); x.stroke(); }],
    schelp: [46, () => { x.globalAlpha = .8; const r = 5 + los() * 9; x.rotate(los() * TAU); x.fillStyle = ['#f6e6d2', '#e9b9a4', '#fff8ee', '#a98f78'][Math.floor(los() * 4)]; x.beginPath(); x.arc(0, 0, r, Math.PI, TAU); x.lineTo(0, r * .9); x.closePath(); x.fill(); x.strokeStyle = 'rgba(70,40,20,.35)'; x.lineWidth = 1; for (let k = -2; k < 3; k++) { x.beginPath(); x.moveTo(0, r * .8); x.lineTo(k * r * .4, -r * .8); x.stroke(); } }],
    ribbel: [70, () => { const b = 50 + los() * 130; x.lineCap = 'round'; for (const [k, a, dy] of [[g.diep, .17, 3], ['#ffffff', .3, 0]]) { x.globalAlpha = a; x.strokeStyle = k; x.lineWidth = 4; x.beginPath(); x.moveTo(-b, dy); x.bezierCurveTo(-b * .4, dy - 13, b * .3, dy + 13, b, dy); x.stroke(); } }],
    blad: [230, () => { x.rotate(los() * TAU); const r = 8 + los() * 14; x.globalAlpha = .82; x.fillStyle = ['#8a5a22', '#a8752c', '#5b6a2c', '#6f3f1c', '#3f5224', '#b98c3c'][Math.floor(los() * 6)]; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * .75, r, 0); x.quadraticCurveTo(0, r * .75, -r, 0); x.fill(); x.globalAlpha = .4; x.strokeStyle = '#2a1a08'; x.lineWidth = 1; x.beginPath(); x.moveTo(-r * 1.3, 0); x.lineTo(r, 0); x.stroke(); }],
    gras: [300, () => { x.lineCap = 'round'; for (let k = 0; k < 6; k++) { x.globalAlpha = .55; x.strokeStyle = ['#5c7426', '#98a848', '#41561c', '#b9be62'][Math.floor(los() * 4)]; x.lineWidth = 2 + los() * 1.6; const s = (los() - .5) * 26; x.beginPath(); x.moveTo((los() - .5) * 12, 8); x.quadraticCurveTo(s * .3, -8, s, -16 - los() * 15); x.stroke(); } }],
    steen: [80, () => { const r = 7 + los() * 30, n = 7; x.rotate(los() * TAU); const p = Array.from({ length: n }, (_, k) => [Math.cos(k * TAU / n) * r * (.75 + los() * .4), Math.sin(k * TAU / n) * r * (.6 + los() * .4)]); for (const [k, a, d] of [[g.diep, .4, 4], ['#a9a6a2', .95, 0]]) { x.globalAlpha = a; x.fillStyle = k; x.beginPath(); p.forEach(([a1, b1]) => x.lineTo(a1 + d, b1 + d)); x.fill(); } }],
    plas: [26, () => { const r = 26 + los() * 70; x.globalAlpha = .42; x.fillStyle = '#1c2a20'; x.beginPath(); x.ellipse(0, 0, r, r * .62, los() * 3, 0, TAU); x.fill(); x.globalAlpha = .35; x.strokeStyle = '#c3d29a'; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, r * .72, r * .4, .2, 3.4, 5.2); x.stroke(); }],
    zwam: [60, () => { const r = 5 + los() * 12, q = x.createRadialGradient(0, 0, 0, 0, 0, r * 4); q.addColorStop(0, '#7df0d8'); q.addColorStop(1, '#7df0d800'); x.globalAlpha = .28; x.fillStyle = q; x.fillRect(-r * 4, -r * 4, r * 8, r * 8); x.globalAlpha = .95; x.fillStyle = '#b8fff0'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = '#4fb8a8'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(Math.cos(k * 2) * r * .5, Math.sin(k * 2) * r * .5, r * .16, 0, TAU); x.fill(); } }],
  }[g.wat];
  if (g.wat === 'kei') for (let r = 0; r < 16; r++) for (let k = 0; k < 12; k++) { const b = T / 12, h = T / 16, X = k * b + (r % 2) * b / 2, kl = ['#a29786', '#8f8474', '#b0a594', '#99907f'][Math.floor(los() * 4)]; leg(X + b / 2, r * h + h / 2, () => { x.globalAlpha = .5; x.fillStyle = g.diep; x.beginPath(); x.roundRect(-b / 2 + 2, -h / 2 + 2, b - 3, h - 3, 14); x.fill(); x.globalAlpha = 1; x.fillStyle = kl; x.beginPath(); x.roundRect(-b / 2 + 4, -h / 2 + 3, b - 9, h - 9, 13); x.fill(); }); }
  // Eerst los getekend, dan neergelegd: zo is de helft over de rand aan de overkant dezelfde.
  else { const b = document.createElement('canvas'), hoofd = x; b.width = b.height = 320; for (let i = 0; i < K[0]; i++) { x = b.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, 320, 320); x.translate(160, 160); K[1](); x = hoofd; leg(los() * T, los() * T, () => { x.globalAlpha = 1; x.drawImage(b, -160, -160); }); } }
  x.globalAlpha = 1; return c;
}

const KLANK = {
  stap: (c, u, { zwaar = .3, zacht, raak }) => { toon(c, u, { f: 120 - zwaar * 34, naar: 48, duur: .13 + zwaar * .14, vol: (zacht ? .13 : .22) + zwaar * .16 }); vlaag(c, u, { f: zacht ? 2100 : 760, duur: .07, vol: .22 }); if (raak) toon(c, u, { f: 440, duur: .22, vol: .035, vorm: 'triangle' }); },
  voor: (c, u) => toon(c, u, { f: 98, naar: 62, duur: .12, vol: .16 }),
  mis: (c, u) => vlaag(c, u, { f: 480, naar: 240, duur: .16, vol: .22 }),
};
const laad = (teken, kleur) => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="-20 -20 40 40" color="${kleur}" fill="${kleur}">${teken}</svg>`)}`; });

let _nu = null;
/** De loop van nu, zodat een toets zelf kan meelopen. */
export const stand = () => _nu;
/**
 * Laat de speler meelopen. Geeft `true` als hij er is (of het overslaat) en `false` als
 * hij zich bedenkt; pas daarna verandert er iets.
 */
export async function loopMee({ beest, omgeving }) {
  document.getElementById('al-overlay')?.remove();
  const soort = soortVan(beest.naam, beest.speed), g = GROND[omgeving] || GROND.forest, W = maakLoop(soort), gang = W.gang, samen = gang.rij.every(r => r[0] === 0);
  const el = document.createElement('div'); el.id = 'al-overlay'; el.className = 'al-overlay'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Loop mee met een ${beest.naam}`);
  el.innerHTML = `<canvas tabindex="0" role="application" aria-label="${samen ? 'Tik op de maat, of gebruik de spatiebalk' : 'Tik links en rechts, of gebruik de pijltjes'}"></canvas>
    <div class="al-boven"><b>${esc(beest.naam)}</b><span>${esc(gang.naam)}</span></div><p class="al-zeg" aria-live="polite"></p>
    <div class="al-onder"><button class="sb-balk-knop" data-al="meteen">${ic('paw-print')} Meteen veranderen</button><button class="sb-balk-knop" data-al="stop">${ic('x')} Toch niet</button></div>`;
  document.body.append(el); const doek = el.querySelector('canvas'), x = doek.getContext('2d'), zeg = (t) => { const p = el.querySelector('.al-zeg'); if (p.textContent !== t) p.textContent = t; };
  const inkt = g.diep, [voet, poot, voetL, pootL, spook] = await Promise.all([laad(VOET, inkt), laad(AFDRUK[soort](), inkt), laad(VOET, '#ffffff'), laad(AFDRUK[soort](), '#ffffff'), laad(AFDRUK[soort](), '#ffe9a8')]);
  const grond = maakGrond(omgeving), patroon = x.createPattern(grond, 'repeat'), los = reeks(`${beest.naam}${Date.now()}`), prenten = [], stof = []; let cam = 0, camNaar = 0, B = 0, H = 0, s = 1, loopt = true, begin = performance.now(), dreun = 0, mis = 0, klaarOp = 0, eind = null;
  const uit = new Promise(ok => { eind = (v) => { if (!eind) return; eind = null; loopt = false; ok(v); }; });
  const maat = () => { s = Math.min(2, window.devicePixelRatio || 1); B = el.clientWidth; H = el.clientHeight; doek.width = B * s; doek.height = H * s; }; maat(); window.addEventListener('resize', maat);
  // Waar stap `i` neerkomt: om en om naast een pad dat zacht slingert. Krabben gaan opzij.
  const PAS = () => klem(H * .15, 84, 150), pad = (y) => Math.sin(y * .0042) * Math.min(80, B * .1);
  const plek = (i, kant) => { const y = i * PAS(), z = soort === 'krab' ? Math.sin(i * .8) * 90 : pad(y); return [z + kant * (['spin', 'insect'].includes(soort) ? 26 : 44), y, (pad(y + 60) - pad(y)) / 60 * .8]; };
  const maatPoot = klem(Math.min(B, H) * .17, 84, 140) * (1 + (gang.zwaar || 0) * .22);
  const prent = (p, a, im, licht) => { x.save(); x.translate(p.x, p.y); x.rotate(p.h); x.scale(p.kant < 0 ? -1 : 1, 1); const m = maatPoot * (p.mens > .5 ? .92 : 1); x.globalAlpha = a * .5; x.drawImage(licht, -m / 2 + 1.5, -m / 2 + 3, m, m); x.globalAlpha = a; x.drawImage(im, -m / 2, -m / 2, m, m); x.restore(); };
  const beeld = (t) => {
    if (!loopt || !el.isConnected) return; cam += (camNaar - cam) * .09; if (klaarOp) cam += (t - klaarOp) * .03; dreun *= .86; const oy = H * .66, mx = B / 2, na = t - begin;
    x.setTransform(s, 0, 0, s, 0, 0); x.save(); x.translate(mx, oy + cam + (los() - .5) * dreun); x.fillStyle = patroon; x.globalAlpha = 1; x.fillRect(-mx, -oy - cam - 20, B, H + 40);
    // Het spoor van het dier ligt er al, vaag; de volgende stap licht op, met een ring die krimpt tot de maat.
    for (let i = Math.max(0, W.i); i < W.i + 6; i++) { const kant = gang.rij[i % gang.rij.length][0], volgende = i === W.i; for (const k of kant ? [kant] : [-1, 1]) { const [X, Y, h] = plek(i, k); let a = volgende ? .95 : .34 - (i - W.i) * .05;
      // Eerst doet het dier het voor: zijn stappen lichten op in de maat.
      if (W.straks === null && na < voorTot) { const d = (na - 500 - tijdVan(i)) / 240; a = d > 0 && d < 1 ? 1 - d * .55 : .22; }
      x.save(); x.translate(X, -Y); x.rotate(h); x.scale(k < 0 ? -1 : 1, 1); const m = maatPoot * (volgende ? 1 + Math.sin(t / 190) * .03 : 1); x.globalAlpha = klem(a); if (spook) x.drawImage(spook, -m / 2, -m / 2, m, m); x.restore();
      if (volgende && k !== (kant ? 0 : 1) && W.straks !== null && !W.klaar) { const r = (W.straks - t) / W.tussen, q = klem(r, -.4, 1); x.globalAlpha = r < -.4 ? .18 : .85; x.strokeStyle = Math.abs(r) < .34 ? '#fff3c4' : '#ffffff'; x.lineWidth = Math.abs(r) < .34 ? 5 : 2.5; x.beginPath(); x.arc(kant ? X : plek(i, 0)[0], -Y, maatPoot * ((kant ? .6 : .95) + Math.max(0, q) * .85), 0, TAU); x.stroke(); } } }
    for (const p of prenten) { const f = p.mens; if (f > 0 && voet) prent(p, f * p.a, voet, voetL); if (f < 1 && poot) prent(p, (1 - f) * p.a, poot, pootL); const d = (t - p.t) / 620; if (d < 1) { x.globalAlpha = (1 - d) * (p.raak ? .8 : .3); x.strokeStyle = p.raak ? '#ffe9a8' : '#ffffff'; x.lineWidth = 4 * (1 - d) + 1; x.beginPath(); x.arc(p.x, p.y, maatPoot * (.5 + d * .7), 0, TAU); x.stroke(); } }
    for (const q of stof) { const d = (t - q.t) / 700; if (d > 1) continue; x.globalAlpha = (1 - d) * .5; x.fillStyle = q.k; x.beginPath(); x.arc(q.x + q.vx * d * 60, q.y + q.vy * d * 60, q.r * (1 + d), 0, TAU); x.fill(); }
    x.restore();
    // De rand wordt donker, en licht op als je er bijna bent.
    const v = x.createRadialGradient(mx, H * .52, Math.min(B, H) * .3, mx, H * .52, Math.max(B, H) * .72); v.addColorStop(0, 'rgba(8,10,4,0)'); v.addColorStop(1, 'rgba(8,10,4,.86)'); x.globalAlpha = 1; x.fillStyle = v; x.fillRect(0, 0, B, H);
    if (klaarOp) { x.globalAlpha = klem((t - klaarOp) / 480) ** 2; x.fillStyle = '#f4ffd8'; x.fillRect(0, 0, B, H); }
    // Hoe ver je bent, als een rij pootjes onder de naam.
    const n = W.n, b = Math.min(26, (B - 40) / n), y0 = 92; for (let i = 0; i < n; i++) { x.globalAlpha = i + .5 < W.ver * n ? 1 : i < W.ver * n ? .6 : .22; if (spook) x.drawImage(spook, mx - n * b / 2 + i * b, y0, b, b); } x.globalAlpha = 1;
    if (mis && t > mis) mis = 0; requestAnimationFrame(beeld);
  };
  const tijdVan = (i) => { let q = 0; for (let k = 0; k < i; k++) q += gang.rij[k % gang.rij.length][1] * gang.tel; return q; }, voorTot = 500 + tijdVan(5) + 240;
  const wijs = samen ? 'Tik op de maat' : soort === 'krab' ? 'Rechts, rechts, links, links' : 'Tik links en rechts, op de maat';
  zeg('Kijk hoe hij loopt'); for (let i = 0; i < 5; i++) setTimeout(() => { if (loopt && W.straks === null) speel(KLANK.voor); }, 500 + tijdVan(i)); setTimeout(() => { if (loopt && W.straks === null) zeg(wijs); }, voorTot);
  const stap = (kant) => {
    if (!loopt || W.klaar) return; const t = performance.now(), i = W.i, moet = W.kant, uitk = W.stap(kant, t); if (!uitk) return;
    if (uitk === 'mis') { mis = t + 300; dreun = 5; speel(KLANK.mis); zeg(moet < 0 ? 'Nu links' : 'Nu rechts'); return; }
    const mens = klem(1.15 - W.ver * 1.45), zwaar = gang.zwaar || .2; for (const k of moet ? [moet] : [-1, 1]) { const [X, Y, h] = plek(i, k); prenten.push({ x: X + (los() - .5) * (uitk === 'raak' ? 3 : 16), y: -Y + (los() - .5) * 6, h: h + (los() - .5) * (uitk === 'raak' ? .08 : .4), kant: k, t, mens, raak: uitk === 'raak', a: uitk === 'raak' ? .92 : .6 }); for (let q = 0; q < 7; q++) { const r = los() * TAU; stof.push({ x: X + Math.cos(r) * 30, y: -Y + Math.sin(r) * 30, vx: Math.cos(r), vy: Math.sin(r), r: 3 + los() * 6, t, k: g.vloer }); } }
    if (stof.length > 90) stof.splice(0, 40); dreun = zwaar * 13; camNaar = plek(W.i, 0)[1]; navigator.vibrate?.(Math.round(12 + zwaar * 22)); speel(KLANK.stap, { zwaar, zacht: gang.zacht, raak: uitk === 'raak' });
    zeg(uitk === 'raak' ? (W.ver > .75 ? 'Bijna' : W.ver > .4 ? 'Je voeten doen al mee' : 'Zo ja') : 'Iets meer op de maat');
    if (W.klaar) { zeg(''); klaarOp = t; setTimeout(() => eind?.(true), 560); }
  };
  doek.addEventListener('pointerdown', (e) => { e.preventDefault(); wek(); const r = doek.getBoundingClientRect(); stap(samen ? 0 : e.clientX < r.x + r.width / 2 ? -1 : 1); });
  const toets = (e) => { if (!loopt) return; const k = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ' ': samen ? 0 : W.kant }[e.key]; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return eind?.(false); } if (k === undefined || e.repeat || (e.key === ' ' && e.target.closest?.('button'))) return; e.preventDefault(); e.stopImmediatePropagation(); stap(samen ? 0 : k); };
  document.addEventListener('keydown', toets, true);
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-al]'); if (k) eind?.(k.dataset.al === 'meteen'); });
  _nu = { W, stap }; void el.offsetWidth; el.classList.add('is-aan'); doek.focus({ preventScroll: true }); requestAnimationFrame(beeld);
  const goed = await uit; _nu = null; document.removeEventListener('keydown', toets, true); window.removeEventListener('resize', maat); el.classList.add('is-weg'); setTimeout(() => el.remove(), goed ? 700 : 260); return goed;
}
