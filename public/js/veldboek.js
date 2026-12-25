// ════════════════════════════════════════════════════════════════════════════
//  HET VELDBOEK — de gedaantes van een Druid
// ════════════════════════════════════════════════════════════════════════════
// Elk Beast binnen je bereik heeft een bladzijde. Wat je nog niet kent staat er
// als vale schets; leer je hem, dan loopt de inkt erin en wordt het een plaat.
// Vanaf diezelfde bladzijde verander je: jouw portret loopt uit, en het dier
// komt eronder vandaan.
//
// De afbeelding en het statblok zijn die van de app (`GET /bron/beesten`), de
// regels die van de server (`klassekracht/vormen`). Dit bestand beslist dus
// niets over wat mag. Het boek zelf (kaft, bladzijden, omslaan) is dat van het
// spreukenboek: zelfde `sb-`-opmaak, met `vb-` voor wat hier anders is.
import { api } from './api.js?v=334';
import { slaOm, slaOpen, vellen } from './omslaan.js?v=4';
import { spoor, afdruk } from './sporen.js?v=1';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const mod = (n) => { const m = Math.floor((Number(n) - 10) / 2); return (m >= 0 ? '+' : '') + m; };

let _h = null;             // wat klassekracht.js meegeeft (zie openen)
let _bron = null;          // naam → statblok; laadt één keer per opening
let _bladen = [];          // de beesten, in de volgorde van het boek
let _idx = 0;
let _blad = null;          // draait er een blad, dan landt dat hiermee meteen
let _bezig = false;
let _omg = '';             // de gekozen omgeving; leeg = waar het dier leeft
let _zoek = '', _filter = '';

const wild = () => _h.kracht()?.klassen.find(k => k.wildshape)?.wildshape;
const klasse = () => _h.kracht()?.klassen.find(k => k.wildshape);
const actie = () => klasse()?.acties.find(a => a.vormen);
const nu = () => klasse()?.actief.map(a => a.gedaante).find(Boolean) || null;
const kent = (naam) => !!wild()?.vormen.some(b => b.naam === naam);
const kleur = (o) => _h.omgeving[o] || _h.omgeving.forest;
const thuis = (b) => b.omgevingen?.[0] || 'forest';

// ── Inkt ─────────────────────────────────────────────────────────────────────
// Hoe laat bereikt de inkt dit punt? Vanuit een paar druppels, met ruis erover
// zodat de rand rafelt. Dat veld is klein en wordt één keer uitgerekend; per
// beeld hoeft er dan alleen vergeleken te worden wat er al nat is.
const VELD = 180;
/** Een vlak van VELD×VELD met per punt het moment (0 tot 1) waarop de inkt er is. */
export function inktVeld(los = Math.random, ratio = 1) {
  const druppels = [[.5, .52, 0], ...Array.from({ length: 5 }, () => [.12 + los() * .76, .12 + los() * .76, .1 + los() * .22])];
  const roosters = [6, 13, 27].map(n => ({ n, w: Float32Array.from({ length: (n + 1) ** 2 }, los) }));
  const ruis = (x, y) => roosters.reduce((s, { n, w }, k) => {
    const X = x * n, Y = y * n, i = Math.min(n - 1, X | 0), j = Math.min(n - 1, Y | 0);
    const f = (t) => t * t * (3 - 2 * t), u = f(X - i), v = f(Y - j), p = (a, b) => w[(j + b) * (n + 1) + i + a];
    return s + ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v) * [.5, .3, .2][k];
  }, 0);
  const veld = new Float32Array(VELD * VELD); let laag = 9, hoog = 0;
  for (let j = 0; j < VELD; j++) for (let i = 0; i < VELD; i++) {
    const x = i / (VELD - 1), y = j / (VELD - 1);
    // Op een brede plaat blijven de vlekken rond: `ratio` rekt de afstand mee.
    const t = Math.min(...druppels.map(([a, b, later]) => Math.hypot((x - a) * ratio, y - b) + later)) + ruis(ratio > 1 ? x : x * ratio, ratio > 1 ? y / ratio : y) * .42;
    const w = veld[j * VELD + i] = Math.fround(t); laag = Math.min(laag, w); hoog = Math.max(hoog, w);
  }
  return veld.map(t => (t - laag) / (hoog - laag));
}

// Teken een beeld zoals `object-fit: cover` met `object-position` het zou doen.
function dek(ctx, img, b, h, focus) {
  const [fx, fy] = (String(focus || '').match(/[\d.]+/g) || [50, 50]).map(x => Number(x) / 100);
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, s = Math.max(b / w0, h / h0);
  ctx.drawImage(img, (b - w0 * s) * (fx ?? .5), (h - h0 * s) * (fy ?? .5), w0 * s, h0 * s);
}
/**
 * Laat `naar` als inkt over `van` lopen op dit canvas. Een beeld is
 * `{img, focus}`, of null voor niets. De rand van de vlek is donkerder, zoals
 * bij waterverf: daar blijft het pigment liggen.
 */
export function inkt(canvas, { van, naar, rand = '#1f3a14', duur = 1500, klaar }) {
  const ctx = canvas.getContext('2d'), b = canvas.width, h = canvas.height;
  const eind = () => { ctx.clearRect(0, 0, b, h); if (naar) dek(ctx, naar.img, b, h, naar.focus); klaar?.(); };
  if (rustig()) { eind(); return () => {}; }
  const veld = inktVeld(Math.random, b / h), maak = (w, k) => { const c = document.createElement('canvas'); c.width = w; c.height = k; return c; };
  const nat = maak(VELD, VELD), zoom = maak(VELD, VELD), laag = maak(b, h), nc = nat.getContext('2d'), zc = zoom.getContext('2d'), lc = laag.getContext('2d');
  const a = nc.createImageData(VELD, VELD), r = zc.createImageData(VELD, VELD);
  const [R, G, B] = [1, 3, 5].map(i => parseInt(rand.slice(i, i + 2), 16));
  for (let i = 0; i < veld.length; i++) { r.data[i * 4] = R; r.data[i * 4 + 1] = G; r.data[i * 4 + 2] = B; }
  const start = performance.now(); let weg = false;
  const beeld = () => {
    if (weg) return;
    const t = Math.min(1, (performance.now() - start) / duur), front = 1.12 * (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
    for (let i = 0; i < veld.length; i++) {
      const d = front - veld[i];
      a.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, d / .03));
      r.data[i * 4 + 3] = d < 0 || d > .11 ? 0 : 215 * (1 - d / .11) * Math.min(1, d / .012) * (1 - t ** 4);
    }
    nc.putImageData(a, 0, 0); zc.putImageData(r, 0, 0);
    ctx.clearRect(0, 0, b, h);
    if (van) dek(ctx, van.img, b, h, van.focus);
    lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, b, h);
    if (naar) dek(lc, naar.img, b, h, naar.focus);
    lc.globalCompositeOperation = 'destination-in'; lc.drawImage(nat, 0, 0, b, h);
    ctx.drawImage(laag, 0, 0); ctx.drawImage(zoom, 0, 0, b, h);
    if (t < 1) requestAnimationFrame(beeld);
  };
  beeld();
  // Het eind hangt aan een timer: een tabblad op de achtergrond tekent niet.
  const af = () => { if (!weg) { weg = true; eind(); } };
  setTimeout(af, duur + 30);
  return af;
}

const laad = (src) => new Promise(ok => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  setTimeout(() => ok(i.complete && i.naturalWidth ? i : null), 2500);   // een trage plaat houdt niets op
});
// Zonder afbeelding is de afdruk zelf het beeld, op de kleur van zijn omgeving.
const alsPlaat = (naam, speed, k) => laad('data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="-34 -34 68 68"><rect x="-34" y="-34" width="68" height="68" fill="${k.b}"/><g fill="${k.a}" color="${k.a}">${afdruk(naam, speed).replace(/<\/?svg[^>]*>/g, '')}</g></svg>`));
const beestPlaat = async (b, k) => {
  const img = b.beeldId && await laad(api.thumbUrl(b.beeldId));
  return img ? { img, focus: b.focus } : { img: await alsPlaat(b.naam, b.speed, k) };
};
const letterPlaat = (naam) => laad('data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#e8d9b4"/><text x="150" y="205" font-size="160" font-family="serif" text-anchor="middle" fill="#5c4322">${esc((naam || '?').trim().charAt(0).toUpperCase())}</text></svg>`));
/** Het portret van een personage: `{thumb, focus, naam}`. */
const mensPlaat = async (p) => {
  const img = p?.thumb && await laad(api.thumbUrl(p.thumb));
  return img ? { img, focus: p.focus } : { img: await letterPlaat(p?.naam) };
};

/** Het portret in `houder` loopt uit en wordt het dier (of, met `terug`, weer de Druid). */
export async function portretWissel(houder, { mens, beest, kleur: k, terug, duur = 1700 }) {
  const [m, d] = await Promise.all([mensPlaat(mens), beestPlaat(beest, k)]);
  if (!houder.isConnected) return;
  const c = document.createElement('canvas'), maat = Math.round(houder.clientWidth * Math.min(2, window.devicePixelRatio || 1)) || 300;
  c.width = c.height = maat; c.className = 'vb-portret-doek';
  houder.append(c);
  inkt(c, { van: terug ? d : m, naar: terug ? m : d, rand: k.b, duur });
}

/** Het moment zelf, over het hele scherm van de speler. Tikken slaat hem over. */
export function wisselMoment({ mens, beest, omgeving, terug }) {
  const k = _omgeving[omgeving] || _omgeving.forest;
  $('vb-wissel')?.remove();
  const ov = document.createElement('div');
  ov.id = 'vb-wissel'; ov.className = 'vb-wissel';
  ov.style.setProperty('--vb-a', k.a); ov.style.setProperty('--vb-b', k.b);
  ov.innerHTML = `
    <div class="vb-wissel-spoor">${spoor(beest.naam, beest.speed, { b: 900, h: 120 })}</div>
    <div class="vb-wissel-portret"></div>
    <div class="vb-wissel-naam">${terug ? 'Weer jezelf' : esc(beest.naam)}</div>`;
  document.body.append(ov);
  void ov.offsetWidth; ov.classList.add('is-aan');
  portretWissel(ov.querySelector('.vb-wissel-portret'), { mens, beest, kleur: k, terug, duur: terug ? 1100 : 1700 });
  const weg = () => { if (!ov.isConnected || ov.classList.contains('is-weg')) return; ov.classList.add('is-weg'); setTimeout(() => ov.remove(), 450); };
  ov.addEventListener('click', weg);
  setTimeout(weg, terug ? 2300 : 3400);
}
let _omgeving = {};
export const zetOmgeving = (o) => { _omgeving = o; };

// ── Het boek ─────────────────────────────────────────────────────────────────

function _bouw() {
  if ($('vb-overlay')) return;
  const el = document.createElement('div');
  el.id = 'vb-overlay'; el.className = 'sb-overlay vb-overlay';
  el.innerHTML = `
    <div class="sb-balk">
      <button class="sb-balk-knop" id="vb-inhoud-knop">${ic('clipboard-list')} Alle dieren</button>
      <span class="sb-balk-rechts">
        ${window._helpBtn?.('veldboek') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="vb-dicht" title="Sluit veldboek" aria-label="Sluit veldboek">${ic('x')}</button>
      </span>
    </div>
    <div class="sb-bak">
      <div class="sb-kaftrand" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <nav class="sb-snede" id="vb-snede" aria-label="Dieren per CR"></nav>
      <div class="sb-book" id="vb-boek">
        <div class="sb-page-left" id="vb-links"></div>
        <div class="sb-page-right" id="vb-rechts"></div>
        <button class="sb-hoek sb-hoek--prev" id="vb-terug" title="Vorig dier" aria-label="Vorig dier">${ic('chevron-left')}</button>
        <button class="sb-hoek sb-hoek--next" id="vb-verder" title="Volgend dier" aria-label="Volgend dier">${ic('chevron-right')}</button>
        <div class="sb-inhoud" id="vb-inhoud" data-geen-veeg>
          <div class="sb-inhoud-kop">
            <div class="sb-inhoud-titel">Alle dieren</div>
            <input type="text" class="sb-toc-search" id="vb-zoek" aria-label="Zoek een dier" placeholder="Zoek dier…">
            <button class="sb-inhoud-dicht" id="vb-inhoud-dicht" title="Sluiten" aria-label="Sluit de lijst">${ic('x')}</button>
          </div>
          <div class="vb-filter" id="vb-filter"></div>
          <div class="sb-toc-list" id="vb-lijst"></div>
        </div>
        <div class="vb-vel" id="vb-vel" hidden></div>
      </div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('vb-dicht', sluit); op('vb-terug', () => ga(_idx - 1)); op('vb-verder', () => ga(_idx + 1));
  op('vb-inhoud-knop', () => _inhoud(!$('vb-inhoud').classList.contains('sb-manage-open'))); op('vb-inhoud-dicht', () => _inhoud(false));
  $('vb-zoek').addEventListener('input', (e) => { _zoek = e.target.value; _lijst(); });
  const schuift = '.vb-tekst, .sb-toc-list, .vb-filter, .vb-vel, .sb-snede';
  for (const soort of ['wheel', 'touchmove']) el.addEventListener(soort, e => { if (!e.target.closest(schuift)) e.preventDefault(); }, { passive: false });
  window._veegNavigatie?.($('vb-boek'), { vorige: () => ga(_idx - 1), volgende: () => ga(_idx + 1), toetsen: false });
  // Eén handler voor alles wat bij elke bladzijde opnieuw getekend wordt.
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-vb]'); if (!k || k.disabled) return;
    const w = k.dataset.w;
    ({ ga: () => { _inhoud(false); ga(_bladen.findIndex(b => b.naam === w)); }, tab: () => ga(Number(w)),
      leer: () => _leer(), ruil: () => _leer(w), vergeet: () => _vergeet(), word: () => _word(), mens: () => _mens(),
      omg: () => _velOmgeving(), kies: () => { _omg = w; _vel(''); _teken(); }, dicht: () => _vel(''),
      filter: () => { _filter = _filter === w ? '' : w; _lijst(); } })[k.dataset.vb]?.();
  });
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('sb-open') || e.target.closest?.('input')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); ga(_idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ga(_idx - 1); }
    if (e.key === 'Escape') { if (!$('vb-vel').hidden) _vel(''); else if ($('vb-inhoud').classList.contains('sb-manage-open')) _inhoud(false); else sluit(); }
  });
}

// Eerst wat je kent, dan de rest op CR. Zo ligt je eigen handvol altijd vooraan.
function _orden() {
  const w = wild(); if (!w) return;
  const namen = new Set(w.vormen.map(b => b.naam));
  _bladen = [...w.vormen, ...w.aanbod.filter(b => !namen.has(b.naam))];
}

const _tegenover = (b, sb) => {
  const e = _h.eigen(), getal = (x) => parseInt(String(x ?? '').match(/-?\d+/)?.[0]);
  const rij = [['AC', b.ac, e.ac], ['STR', sb.str, e.str], ['DEX', sb.dex, e.dex], ['CON', sb.con, e.con]];
  return `<dl class="vb-meten">${rij.map(([l, v, jij]) => {
    const n = getal(v), j = getal(jij), hoger = n > j ? ' is-hoger' : n < j ? ' is-lager' : '';
    return `<div class="vb-maat${hoger}"><dt>${l}</dt><dd>${esc(v ?? '–')}${l === 'AC' || v == null ? '' : `<i>${mod(v)}</i>`}</dd>${jij ? `<dd class="vb-jij">jij ${esc(String(jij).replace(/\s*\(.*$/, ''))}</dd>` : ''}</div>`;
  }).join('')}</dl>`;
};

function _plaatHtml(b, ken) {
  return `
    <div class="vb-plaat${ken ? '' : ' vb-plaat--schets'}${b.beeldId ? '' : ' vb-plaat--leeg'}">
      ${b.beeldId ? `<img src="${api.thumbUrl(b.beeldId)}" alt="" data-geen-beeld="1"${b.focus ? ` style="object-position:${esc(b.focus)}"` : ''} onerror="this.parentNode.classList.add('vb-plaat--leeg');this.remove()">` : ''}
      ${afdruk(b.naam, b.speed)}
      <span class="vb-hoekjes" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    </div>`;
}

function _teken() {
  const b = _bladen[_idx], w = wild(); if (!b || !w) return;
  const sb = _bron?.get(b.naam) || {}, ken = kent(b.naam), ben = nu(), a = actie(), o = _omg || thuis(b), k = kleur(o);
  const bron = klasse().bronnen.find(x => x.key === a.bron);
  for (const p of [$('vb-links'), $('vb-rechts')]) { p.style.setProperty('--vb-a', k.a); p.style.setProperty('--vb-b', k.b); p.dataset.aged = _idx % 3; }
  $('vb-links').innerHTML = `
    ${_plaatHtml(b, ken)}
    <div class="vb-spoor">${spoor(b.naam, b.speed)}</div>
    <div class="sb-onder">
      <div class="sb-bijschrift"><b>${esc([sb.size, sb.type || 'Beast'].filter(Boolean).join(' '))}</b><span>CR ${esc(b.cr)}</span></div>
      <div class="vb-over" title="Wild Shape: ${bron?.over ?? 0} van ${bron?.max ?? 0} over"><span class="vb-bollen">${Array.from({ length: bron?.max || 0 }, (_, i) => `<i class="${i < bron.over ? 'is-over' : ''}"></i>`).join('')}</span>Wild Shape</div>
    </div>`;
  const blok = (kop, t) => t ? `<h3>${kop}</h3>${window._sbMdBlokHtml?.(t) ?? esc(t)}` : '';
  const regel = (kop, t) => t ? `<p class="vb-regel"><b>${kop}</b> ${esc(t)}</p>` : '';
  $('vb-rechts').innerHTML = `
    <header class="sb-kop"><div class="sb-kop-tekst"><h2 class="vb-naam">${esc(b.naam)}</h2>
      <div class="vb-leeft">${b.omgevingen.map(x => `<span>${ic(kleur(x).icoon)} ${esc(kleur(x).label)}</span>`).join('')}</div></div></header>
    <div class="sb-right-content vb-tekst">
      ${_tegenover(b, sb)}
      ${regel('Speed', b.speed)}${regel('Senses', sb.senses)}${regel('Skills', sb.skills)}
      ${blok('Traits', sb.traits)}${blok('Actions', sb.actions)}${blok('Reactions', sb.reactions)}
    </div>
    <div class="vb-doen">${_doenHtml(b, ken, ben, a, o)}</div>
    <footer class="sb-voet"><span>${_idx + 1} van ${_bladen.length}</span></footer>`;
  $('vb-links').classList.remove('sb-page-left--smal');
  $('vb-rechts').querySelector('.vb-tekst').addEventListener('scroll', _lezen, { passive: true });
  _snede();
}
// Lees je door, dan maakt de plaat op een telefoon plaats voor de tekst — alleen
// als er daarna nog iets te schuiven valt, anders klappert hij heen en weer.
function _lezen(e) {
  const t = e.target, links = $('vb-links'), smal = links.classList.contains('sb-page-left--smal');
  links.classList.toggle('sb-page-left--smal', smal ? t.scrollTop > 0 : t.scrollTop > 12 && t.scrollHeight - t.clientHeight > links.querySelector('.vb-plaat').offsetHeight + 60);
}

function _doenHtml(b, ken, ben, a, o) {
  if (ben) return `<span class="vb-zeg">Je bent nu een ${esc(ben.naam)}</span><button class="vb-knop" data-vb="mens">${ic('user')} Weer jezelf</button>`;
  if (!ken) return `<span class="vb-zeg">Je kent er ${wild().vormen.length} van ${wild().bekend}</span><button class="vb-knop vb-knop--leer" data-vb="leer">${ic('feather')} Leer deze gedaante</button>`;
  return `<button class="vb-stil" data-vb="vergeet" title="Haal deze gedaante uit je veldboek">Vergeet</button>
    <button class="vb-stil vb-stil--omg" data-vb="omg" title="In welke omgeving verander je?">${ic(kleur(o).icoon)} ${esc(kleur(o).label)}</button>
    <button class="vb-knop" data-vb="word"${a.beschikbaar ? '' : ` disabled title="${esc(a.waarom)}"`}>${ic('paw-print')} ${a.beschikbaar ? 'Verander' : 'Geen Wild Shape over'}</button>`;
}

// De tabjes aan de snede: jouw gedaantes, en dan per CR.
function _snede() {
  const tabs = []; const n = wild().vormen.length;
  if (n) tabs.push({ i: 0, tot: n, t: ic('paw-print'), l: 'Jouw gedaantes' });
  _bladen.slice(n).forEach((b, j) => { const v = tabs.at(-1); if (v?.cr === b.cr) v.tot++; else tabs.push({ i: n + j, tot: n + j + 1, t: esc(b.cr), l: `CR ${esc(b.cr)}`, cr: b.cr }); });
  $('vb-snede').innerHTML = tabs.map(t => `<button class="sb-tab${_idx >= t.i && _idx < t.tot ? ' is-aan' : ''}" data-vb="tab" data-w="${t.i}" aria-label="${t.l}" title="${t.l}">${t.t}</button>`).join('');
}

function ga(naar) {
  const n = _bladen.length; if (!n) return;
  const doel = ((naar % n) + n) % n; if (doel === _idx) return;
  _blad?.(); _vel('');
  const richting = Math.sign(doel - _idx), aantal = vellen(doel - _idx);
  _blad = slaOm({ boek: $('vb-boek'), links: $('vb-links'), rechts: $('vb-rechts'), richting, aantal,
    ververs: () => { _idx = doel; _omg = ''; _teken(); }, klaar: () => { _blad = null; } });
}

// ── Alle dieren ──────────────────────────────────────────────────────────────
function _inhoud(open) {
  $('vb-inhoud').classList.toggle('sb-manage-open', open);
  if (open) { _blad?.(); _vel(''); _lijst(); }
}
function _lijst() {
  const plat = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), n = wild().vormen.length;
  $('vb-filter').innerHTML = wild().omgevingen.map(o => `<button data-vb="filter" data-w="${o}" class="${o === _filter ? 'is-aan' : ''}" aria-pressed="${o === _filter}">${ic(kleur(o).icoon)} ${esc(kleur(o).label)}</button>`).join('');
  const groepen = [];
  _bladen.forEach((b, i) => {
    if (_filter && !b.omgevingen.includes(_filter)) return;
    if (_zoek && !plat(b.naam).includes(plat(_zoek.trim()))) return;
    const kop = i < n ? `Jouw gedaantes (${n} van ${wild().bekend})` : `CR ${b.cr}`;
    if (groepen.at(-1)?.kop !== kop) groepen.push({ kop, r: [] });
    groepen.at(-1).r.push(`<button class="vb-dier${i === _idx ? ' is-hier' : ''}${i < n ? '' : ' vb-dier--schets'}" data-vb="ga" data-w="${esc(b.naam)}">
      <span class="vb-dier-beeld">${afdruk(b.naam, b.speed)}${b.beeldId ? `<img src="${api.thumbUrl(b.beeldId)}" alt="" loading="lazy" onerror="this.remove()"${b.focus ? ` style="object-position:${esc(b.focus)}"` : ''}>` : ''}</span>
      <span class="vb-dier-naam">${esc(b.naam)}</span><span class="vb-dier-info">AC ${esc(b.ac)}</span></button>`);
  });
  $('vb-lijst').innerHTML = groepen.map(g => `<section><div class="sb-toc-level-header">${esc(g.kop)}</div><div class="vb-dieren">${g.r.join('')}</div></section>`).join('') || '<p class="sb-toc-empty">Geen dier gevonden binnen jouw CR.</p>';
}

// ── Een los vel onderaan: kiezen waar je verandert, of wie er plaatsmaakt ────
function _vel(html) { const v = $('vb-vel'); v.hidden = !html; v.innerHTML = html ? `<button class="sb-inhoud-dicht" data-vb="dicht" title="Sluiten" aria-label="Sluiten">${ic('x')}</button>${html}` : ''; }
function _velOmgeving() {
  const b = _bladen[_idx], o = _omg || thuis(b);
  _vel(`<h3>Waar verander je?</h3><div class="vb-keuzes">${wild().omgevingen.map(x => `<button data-vb="kies" data-w="${x}" class="${x === o ? 'is-aan' : ''}" style="--vb-a:${kleur(x).a};--vb-b:${kleur(x).b}">${ic(kleur(x).icoon)} ${esc(kleur(x).label)}</button>`).join('')}</div>`);
}
function _velRuil(b) {
  _vel(`<h3>Je kent er al ${wild().bekend}. Wie maakt plaats voor ${esc(b.naam)}?</h3><div class="vb-keuzes">${wild().vormen.map(x => `<button data-vb="ruil" data-w="${esc(x.naam)}">${ic('paw-print')} ${esc(x.naam)}</button>`).join('')}</div>`);
}

// ── Doen ─────────────────────────────────────────────────────────────────────
async function _doe(f) {
  if (_bezig) return; _bezig = true;
  try { await f(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; }
}
const _bewaar = async (namen) => { await api.put(`/characters/${_h.id}/klassekracht/vormen`, { vormen: namen }); await _h.ververs(); };

function _leer(ruil) {
  const b = _bladen[_idx], w = wild();
  if (!ruil && w.vormen.length >= w.bekend) return _velRuil(b);
  return _doe(async () => {
    // Hij komt op de plek van wie er weggaat, anders achteraan bij wat je kent.
    const namen = w.vormen.map(x => x.naam);
    if (ruil) namen[namen.indexOf(ruil)] = b.naam; else namen.push(b.naam);
    await _bewaar(namen);
    _vel(''); _hier(b.naam); _inktInPlaat(b);
  });
}
const _vergeet = () => _doe(async () => {
  const b = _bladen[_idx];
  await _bewaar(wild().vormen.map(x => x.naam).filter(n => n !== b.naam));
  _hier(b.naam);
});
// Het boek is opnieuw geordend; jij blijft bij hetzelfde dier.
function _hier(naam) { _blad?.(); _orden(); _idx = Math.max(0, _bladen.findIndex(b => b.naam === naam)); _teken(); }

// De schets wordt een plaat: dezelfde inkt als bij het veranderen.
async function _inktInPlaat(b) {
  const plaat = document.querySelector('#vb-links .vb-plaat'); if (!plaat) return;
  plaat.classList.add('vb-plaat--vers');
  if (!b.beeldId || rustig()) return;
  const img = await laad(api.thumbUrl(b.beeldId)); if (!img || !plaat.isConnected) return;
  const c = document.createElement('canvas'), s = Math.min(2, window.devicePixelRatio || 1);
  c.width = plaat.clientWidth * s; c.height = plaat.clientHeight * s; c.className = 'vb-inkt';
  plaat.classList.add('vb-plaat--loopt'); plaat.append(c);
  inkt(c, { naar: { img, focus: b.focus }, rand: kleur(thuis(b)).b, duur: 1500, klaar: () => { c.remove(); plaat.classList.remove('vb-plaat--loopt'); } });
}

const _word = () => _doe(async () => {
  const b = _bladen[_idx], o = _omg || thuis(b);
  _h.eigenKlik();
  await api.post(`/characters/${_h.id}/klassekracht`, { klasse: 'druid', actie: actie().id, tekst: b.naam, omgeving: o });
  const mens = _h.mens(); await _h.ververs(); sluit();
  wisselMoment({ mens, beest: b, omgeving: o });
});
const _mens = () => _doe(async () => { await _h.mensWorden(); _teken(); });

export function openen(h) {
  _h = h; if (!wild()) return;
  _bouw(); _orden(); _zoek = ''; _filter = ''; _omg = ''; $('vb-zoek').value = '';
  _idx = Math.max(0, _bladen.findIndex(b => b.naam === (h.naam || nu()?.naam)));
  const ov = $('vb-overlay');
  const leer = window._dobbel3d?.STIJLEN?.druid?.rgb; if (leer) ov.style.setProperty('--sb-leer', `rgb(${leer.join(' ')})`);
  _inhoud(false); _vel(''); _teken();
  // De statblokken komen erachteraan; de bladzijde staat er dan al.
  if (!_bron) api.get('/bron/beesten').then(r => {
    _bron = new Map(r.beesten.map(b => [b.naam, b.statblock?.statblock || b.statblock || {}]));
    if (ov.classList.contains('sb-open')) { _blad?.(); _teken(); }
  }).catch(() => {});
  ov.style.display = ''; void ov.offsetWidth;
  ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
  const kaft = document.createElement('div'); kaft.className = 'sb-kaft vb-kaft';
  kaft.innerHTML = `<i></i><i></i><i></i><i></i><div class="sb-kaft-titel">${afdruk(_bladen[_idx]?.naam)}<span>Veldboek</span><small>${esc(h.mens()?.naam || '')}</small></div>`;
  _blad?.();
  _blad = slaOpen({ boek: $('vb-boek'), links: $('vb-links'), kaft, klaar: () => { _blad = null; } });
}
export function sluit() {
  _blad?.(); const ov = $('vb-overlay'); if (!ov) return;
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  _bron = null;   // de DM kan intussen een plaat of statblok bijstellen
  setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 350);
}
/** Er kwam een nieuwe stand binnen (de DM deed iets, of een rust): teken bij. */
export function bijgewerkt() {
  if (!$('vb-overlay')?.classList.contains('sb-open') || _bezig || _blad) return;
  if (!wild()) return sluit();
  _hier(_bladen[_idx]?.naam);
}
