// ════════════════════════════════════════════════════════════════════════════
//  DE MEDAILLEKAST: Weapon Mastery van een martial
// ════════════════════════════════════════════════════════════════════════════
// Een vitrine met fluweel. Boven hangen de medailles: elk wapen waarvan je de
// mastery property mag gebruiken. Daaronder de gouden orden, een voor elke class
// feature; wat je nog moet verdienen is een afdruk in het fluweel met het level
// erin. Onderaan de lintjes van je training. Wat je aantikt ligt ernaast op een
// oorkonde, en bij een wapen tekent iemand voor je uit wat de mastery doet.
//
// De server zegt hoeveel wapens je kent (`klassekracht/mastery`), de tekeningen
// komen uit medaille.js en schets.js, de klanken uit kast-klank.js.
import { stijl, vaandel } from './subklasse.js?v=1';
import { api } from './api.js?v=334';
import { zetVerf } from './blauwdruk.js?v=5';
import { afdruk, lintje, MASTERY, medaille } from './medaille.js?v=5';
import { schetsSvg, speelSchets } from './schets.js?v=10';
import { decorVan } from './waterverf.js?v=4';
import { HOED } from './schetspapier.js?v=11';
import { gereedschap } from './schetsvolk.js?v=4';
import { tegenVan, vijandVan } from './schetsvijand.js?v=2';
import { knopHtml as featSchets, speel as speelFeat } from './schetsen.js?v=14';
import { kastKlank } from './kast-klank.js?v=7';
import { isStil, wek, zetStil } from './werkbank-klank.js?v=8';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const plat = (s) => String(s || '').toLowerCase();
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

let _h = null, _cat = null, _orden = null;   // wat klassekracht.js meegeeft; de wapens; je class features
let _op = '', _als = '';                     // wat er op de oorkonde staat (`w:War Pick`, `o:Action Surge`), en als welke mastery
let _zoek = '', _bezig = false, _stop = null, _reik = null, _vers = null;

const kast = () => _h?.kracht()?.medailles, naam = () => _h?.kracht()?.persoon?.naam || '';
const wapen = (n) => kast()?.wapens.find(w => w.naam === n);
const tekst = (m) => _cat?.masteries.find(x => x.naam === m)?.desc || '';
const plus = (x) => (x < 0 ? `−${-x}` : `+${x}`);
const wapenFeiten = (w) => [w.damage, `${w.soort} ${w.afstand ? 'Ranged' : 'Melee'}`, ...String(w.eigenschappen || '').split(/, (?![^(]*\))/)].filter(Boolean);

// ── Het meubel ───────────────────────────────────────────────────────────────
function _bouw() {
  if ($('mk-overlay')) return;
  zetVerf();
  const el = document.createElement('div');
  el.id = 'mk-overlay'; el.className = 'sb-overlay mk-overlay';
  el.innerHTML = `
    <div class="sb-balk">
      <button class="sb-balk-knop" id="mk-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="mk-geluid"></button>${window._helpBtn?.('medaillekast') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="mk-dicht" title="Sluit de kast" aria-label="Sluit de kast">${ic('x')}</button></span>
    </div>
    <div class="mk-kast" id="mk-kast">
      <div class="mk-binnenkant">
        <div class="mk-fluweel" id="mk-fluweel"></div>
        <div class="mk-oorkonde" id="mk-oorkonde"></div>
        <i class="mk-ruit"></i>
      </div>
      <div class="pc-beheer mk-beheer" id="mk-beheer">
        <div class="pc-beheer-kop"><h2>Weapon Mastery</h2>
          <input type="text" class="sb-toc-search" id="mk-zoek" aria-label="Zoek een wapen of mastery" placeholder="Zoek wapen of mastery…">
          <button class="sb-inhoud-dicht" id="mk-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div>
        <div class="vb-max pc-max" id="mk-max"></div>
        <div class="pc-lijst" id="mk-lijst"></div>
      </div>
      <div class="mk-reik" id="mk-reik"></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('mk-dicht', sluit); op('mk-beheer-knop', () => _beheer(!_open())); op('mk-beheer-dicht', () => _beheer(false));
  op('mk-geluid', () => { zetStil(!isStil()); _tekenGeluid(); kastKlank('speld'); }); op('mk-reik', () => _reik?.());
  $('mk-zoek').addEventListener('input', (e) => { _zoek = e.target.value; _tekenLijst(); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-mk]'); if (!k) return;
    const w = k.dataset.w;
    ({ op: () => _kies(w), beheer: () => _beheer(true), pop: () => _speel(0, true), als: () => { _als = w; _tekenOorkonde(); $('mk-oorkonde').scrollTo({ top: 0, behavior: 'smooth' }); _speel(200); },
      zet: () => _zet(w), los: () => _los(w), meer: () => _meer(1), minder: () => _meer(-1) })[k.dataset.mk]?.();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return;
    if (_reik) _reik(); else if (_open()) _beheer(false); else sluit();
  });
}
const _open = () => $('mk-beheer').classList.contains('is-open');
function _tekenGeluid() {
  const k = $('mk-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit';
  k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t);
}

// ── De vitrine ───────────────────────────────────────────────────────────────
function _teken() {
  const q = kast(); if (!q) return;
  const orden = _orden || [], bestaat = (s) => (s[0] === 'w' ? wapen(s.slice(2)) : orden.some(o => o.naam === s.slice(2)));
  if (!_op || !bestaat(_op)) { _op = q.wapens[0] ? `w:${q.wapens[0].naam}` : ''; _als = ''; }
  const leeg = Math.max(0, q.max - q.wapens.length), bak = $('mk-fluweel'), y = bak.scrollTop, x = bak.querySelector('.mk-rij--wapens')?.scrollLeft || 0;
  const knop = (s, inhoud, label, klas = '') => `<button class="mk-stuk${s === _op ? ' is-op' : ''} ${klas}" data-mk="op" data-w="${esc(s)}" aria-pressed="${s === _op}">${inhoud}<span>${label}</span></button>`;
  // Je vaandel hangt aan weerszijden van je naam; wie twee subclasses heeft, hangt ze allebei op.
  const vlag = (k) => vaandel(k.id, k.sub, ic(window.vaardigheden?.iconen?.klasse?.[k.naam] || 'shield')), v = q.klassen.map(vlag).filter(Boolean);
  bak.style.setProperty('--mk-tint', q.klassen.map(k => stijl(k.id, k.sub)?.kleur).find(Boolean) || 'transparent');
  bak.innerHTML = `
    <div class="mk-kop">${v[0] || ''}<div class="mk-plaatje"><b>${esc(naam())}</b><span>${q.klassen.map(k => `${esc(k.naam)} ${k.level}${k.sub ? `, ${esc(k.sub)}` : ''}`).join(' · ')}</span></div>${v[1] || (v[0] ? vlag(q.klassen.find(k => stijl(k.id, k.sub))) : '')}</div>
    <div class="mk-rij mk-rij--wapens">${q.wapens.map(w => knop(`w:${w.naam}`, medaille({ mastery: w.mastery, wapen: w.naam, soort: w.soort }), `${esc(w.naam)}<small>${esc(w.mastery)}</small>`, _vers === w.naam ? 'is-vers' : '')).join('')}${Array.from({ length: leeg }, () => `<button class="mk-stuk mk-stuk--leeg" data-mk="beheer" title="Kies een wapen">${afdruk()}<span>${ic('plus')} Kies</span></button>`).join('')}</div>
    ${orden.length ? `<div class="mk-rij mk-rij--orden">${orden.map((o, i) => knop(`o:${o.naam}`, o.heeft ? medaille({ orde: ic(o.icoon === 'hexagon' ? 'award' : o.icoon), nr: i }) : afdruk(String(o.level)), esc(o.naam), o.heeft ? '' : 'mk-stuk--straks')).join('')}</div>` : ''}
    <div class="mk-lintjes">${q.training.map(t => `<span class="mk-baret mk-baret--${t.soort}"><i></i>${esc(t.naam)}</span>`).join('')}</div>`;
  bak.scrollTop = y;
  // Op een telefoon passen de medailles niet naast elkaar: de gekozen hoort in beeld.
  const rij = bak.querySelector('.mk-rij--wapens'), op = rij.querySelector('.is-op'); rij.scrollLeft = x;
  if (op) { const a = op.getBoundingClientRect(), b = rij.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) rij.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
  _tekenOorkonde();
}
function _kies(s) { if (s === _op) return _speel(0, true); _op = s; _als = ''; kastKlank('kaart'); _teken(); $('mk-oorkonde').scrollTop = 0; $('mk-oorkonde').classList.remove('is-vers'); void $('mk-oorkonde').offsetWidth; $('mk-oorkonde').classList.add('is-vers'); _speel(rustig() ? 0 : 380); }

function _tekenOorkonde() {
  _stop?.(); _stop = null;
  const q = kast(), el = $('mk-oorkonde'), kop = `<p class="mk-aanhef">Oorkonde</p>`, voet = (z) => `<div class="mk-voet"><span class="mk-hand">${esc(naam())}</span><span class="mk-zegel" style="--zegel:${z}">${ic('swords')}</span></div>`;
  if (!_op) {
    el.innerHTML = `<div class="mk-vel">${kop}<h1>Weapon Mastery</h1><p class="mk-tekst">Je beheerst ${q.max} soorten wapens. Voor elk ervan komt hier een medaille te hangen.</p><button class="mk-knop" data-mk="beheer">${ic('plus')} Kies je wapens</button></div>`; return;
  }
  if (_op[0] === 'o') {
    const o = _orden.find(x => x.naam === _op.slice(2));
    el.innerHTML = `<div class="mk-vel">${kop}<h1>${esc(o.naam)}</h1><p class="mk-feiten"><span>${esc(o.van)}</span><span>Level ${o.level}</span></p>${o.heeft ? '' : `<p class="mk-straks">Verdien je op level ${o.level}</p>`}${featSchets(o.naam, o.van, o.klasse).replace('data-schets', 'data-mk="pop" data-schets')}<div class="mk-tekst mk-tekst--lang">${o.html}</div>${o.heeft ? voet('#7a1620') : ''}</div>`;
    window.glossary?.applyDom?.(el.querySelector('.mk-tekst')); return;
  }
  const w = wapen(_op.slice(2)), m = _als || w.mastery, keus = q.tactical.length ? [w.mastery, ...q.tactical.filter(t => t !== w.mastery)] : [];
  const getal = m === 'Topple' ? `Save DC ${w.dc}` : m === 'Graze' ? `${Math.max(0, w.mod)} damage bij een misser` : '';
  el.innerHTML = `<div class="mk-vel">${kop}
    <h1>${esc(w.naam)}</h1>
    <p class="mk-feiten">${wapenFeiten(w).map(f => `<span>${esc(f)}</span>`).join('')}</p>
    <button class="mk-pop-knop" data-mk="pop" title="Speel het nog eens" aria-label="Laat nog eens zien wat ${esc(m)} doet"><canvas class="sc-verf" width="640" height="300"></canvas>${schetsSvg(w, m)}<i>${ic('play')}</i></button>
    <div class="mk-band" style="--lint:${lintje(m)}"><b>${esc(m)}</b>${getal ? `<span>${getal}</span>` : ''}</div>
    <p class="mk-tekst">${esc(tekst(m))}</p>
    ${keus.length ? `<div class="mk-tactical"><span>Tactical Master</span>${keus.map(k => `<button data-mk="als" data-w="${k}" aria-pressed="${k === m}">${k}</button>`).join('')}</div>` : ''}
    ${voet(MASTERY[m].email)}${SRD}</div>`;
}
// De plek achter de slag is die van je eigen (sub)class.
const _decor = (naam) => { const k = kast().klassen[0]; const d = decorVan(k?.sub, k?.naam || 'Fighter'); return { ...d, hoed: HOED[d.klas], tegen: vijandVan(tegenVan(wapen(naam)?.naam, d.plek)), tooi: gereedschap }; };
// `vlug`: de tekening staat er al, dus alleen de slag nog een keer.
function _speel(na = 0, vlug = false) {
  _stop?.(); _stop = null;
  const svg = $('mk-oorkonde').querySelector('.mk-toneel'); if (!svg) return;
  const orde = svg.closest('.sf-knop'), t = setTimeout(() => { if (svg.isConnected) _stop = orde ? speelFeat(orde, { vlug }) : speelSchets(svg, wapen(_op.slice(2)), kastKlank, vlug, _decor(_op.slice(2))); }, na); _stop = () => clearTimeout(t);
}

// ── Beheer ───────────────────────────────────────────────────────────────────
function _beheer(aan) {
  if (aan === _open() || _bezig) return;
  $('mk-beheer').classList.toggle('is-open', aan); $('mk-beheer-knop').classList.toggle('active', aan);
  if (aan) { _stop?.(); _zoek = ''; $('mk-zoek').value = ''; _tekenLijst(); $('mk-lijst').scrollTop = 0; } else _teken();
}
function _tekenLijst() {
  const q = kast(); if (!q || !_cat) return;
  $('mk-max').innerHTML = `<div class="vb-teller"><span>Wapens</span><button data-mk="minder" aria-label="Aantal omlaag">${ic('minus')}</button><b>${q.max}</b><button data-mk="meer" aria-label="Aantal omhoog">${ic('plus')}</button>${q.meer ? `<i>regel: ${q.regel}</i>` : ''}</div><div class="vb-teller"><em>${q.wapens.length} gekozen</em></div>`;
  const z = plat(_zoek.trim()), ids = q.klassen.map(k => k.id);
  const rij = (w) => {
    const ken = !!wapen(w.naam), vreemd = !w.past.some(id => ids.includes(id)), klein = [w.damage, w.soort, ...wapenFeiten(w).slice(2).map(f => f.replace(/ \(.*/, ''))].join(' · ');
    return `<div class="pc-rij mk-wapenrij${ken ? ' is-ken' : ''}${vreemd ? ' is-ver' : ''}"><span class="mk-wapenrij-beeld">${medaille({ mastery: w.mastery, wapen: w.naam, soort: w.soort, klein: true })}</span>
      <div class="pc-rij-naam"><b>${esc(w.naam)}</b><small>${vreemd ? 'valt buiten je class · ' : ''}${esc(klein)}</small></div>
      <button class="vb-dier-zet" data-mk="${ken ? 'los' : 'zet'}" data-w="${esc(w.naam)}" aria-pressed="${ken}" title="${ken ? 'Leg af' : 'Kies'}" aria-label="${ken ? 'Leg af' : 'Kies'} ${esc(w.naam)}">${ic(ken ? 'check' : 'plus')}</button></div>`;
  };
  const groepen = _cat.masteries.map(m => [m, _cat.wapens.filter(w => w.mastery === m.naam && (!z || plat(`${w.naam} ${m.naam} ${w.soort} ${w.damage} ${w.eigenschappen}`).includes(z)))]).filter(([, l]) => l.length);
  $('mk-lijst').innerHTML = !groepen.length ? '<p class="sb-toc-empty">Geen wapen gevonden.</p>'
    : groepen.map(([m, l]) => `<section><h3 class="mk-groep" style="--lint:${lintje(m.naam)}">${esc(m.naam)}</h3><p class="mk-groep-tekst">${esc(m.desc)}</p><div class="pc-rijen">${l.map(rij).join('')}</div></section>`).join('') + SRD;
}
async function _stuur(wat) {
  _h.eigenKlik?.(); await api.put(`/characters/${_h.id}/klassekracht/mastery`, wat); await _h.ververs();
}
async function _doe(f) {
  if (_bezig) return; _bezig = true;
  try { await f(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; }
}
const _namen = () => kast().wapens.map(w => w.naam);
const _zet = (n) => _doe(async () => {
  const q = kast();
  if (q.wapens.length >= q.max) { window._showToast?.(`Je beheerst er ${q.max}. Leg er eerst een af, of zet het aantal hoger.`); return; }
  await _stuur({ wapens: [..._namen(), n] });
  const w = wapen(n); if (!w) return;
  // De medaille wordt uitgereikt en hangt daarna op haar plek.
  await uitreiken($('mk-reik'), { naam: n, mastery: w.mastery, soort: w.soort }, (f) => { _reik = f; }); _reik = null;
  _op = `w:${n}`; _als = '';
  if (kast().wapens.length >= kast().max) { $('mk-beheer').classList.remove('is-open'); $('mk-beheer-knop').classList.remove('active'); _vers = n; _teken(); _vers = null; kastKlank('speld'); _speel(700); } else _tekenLijst();
});
const _los = (n) => _doe(async () => { await _stuur({ wapens: _namen().filter(x => x !== n) }); _tekenLijst(); });
const _meer = (d) => _doe(async () => { await _stuur({ meer: { mastery: kast().meer + d } }); _tekenLijst(); });

// ── Uitreiken ────────────────────────────────────────────────────────────────
/** De medaille daalt neer, zwaait uit en krijgt haar licht. `kap` geeft de aanroeper een knop om door te gaan. */
export async function uitreiken(el, m, kap = () => {}, wie = '') {
  let klaar; const eerder = new Promise(ok => { klaar = ok; });
  el.innerHTML = `<div class="mk-reik-stralen"></div><div class="mk-reik-medaille">${medaille({ mastery: m.mastery, wapen: m.naam, soort: m.soort })}</div>
    <div class="mk-reik-tekst"><b>${esc(m.naam)}</b><span>${wie ? `${esc(wie)} · ` : ''}${esc(m.mastery)}</span></div>`;
  el.classList.add('is-aan'); kap(() => klaar());
  kastKlank('roffel');
  const slot = setTimeout(() => { kastKlank('fanfare'); el.classList.add('is-vol'); }, rustig() ? 0 : 1100);
  await Promise.race([wacht(rustig() ? 1500 : wie ? 5200 : 3300), eerder]);
  clearTimeout(slot); el.classList.add('is-weg'); await wacht(rustig() ? 0 : 320); el.classList.remove('is-aan', 'is-vol', 'is-weg'); el.innerHTML = '';
}
/** Op het tafelscherm dezelfde uitreiking, over het hele scherm. */
export async function moment(d) {
  zetVerf(); document.getElementById('kk-moment')?.remove();
  const el = document.createElement('div'); el.id = 'kk-moment'; el.className = 'kk-moment mk-reik mk-reik--tafel';
  document.body.append(el); void el.offsetWidth; await uitreiken(el, d.medaille, () => {}, d.naam); el.remove();
}

export function openen(h) {
  _h = h; if (!kast()) return;
  _bouw(); wek(); _tekenGeluid(); _op = h.naar ? `w:${h.naar}` : ''; _als = ''; _orden = null;
  $('mk-beheer').classList.remove('is-open'); $('mk-beheer-knop').classList.remove('active');
  const ov = $('mk-overlay'); ov.style.display = '';
  _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
  const er = () => ov.classList.contains('sb-open'), bij = () => { if (!er()) return; if (_open()) _tekenLijst(); else { _teken(); _speel(500); } };
  Promise.all([_cat || api.get('/medaillekast/wapens').then(r => { _cat = r; }), (window.progressie?.onderscheidingen?.(kast().klassen) || Promise.resolve([])).then(o => { _orden = o; })].map(p => Promise.resolve(p).catch(() => {}))).then(bij);
}
export function sluit() {
  const ov = $('mk-overlay'); if (!ov) return;
  _stop?.(); _stop = null; _reik?.();
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 420);
}
/** Er kwam een nieuwe stand binnen (een level-up, of de DM): teken bij, behalve midden in iets van jezelf. */
export function bijgewerkt() {
  const ov = $('mk-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return;
  if (!kast()) return sluit();
  if (_open()) _tekenLijst(); else _teken();
}
