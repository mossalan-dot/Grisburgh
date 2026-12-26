// ════════════════════════════════════════════════════════════════════════════
//  DE WERKBANK — de Magic Item Plans van een Artificer
// ════════════════════════════════════════════════════════════════════════════
// Geen boek maar een tekentafel. Elk plan dat je kent ligt opgerold in het rek;
// tik je hem aan, dan rolt de blauwdruk uit. Na een Long Rest bouw je hem: de
// onderdelen schuiven los, jij zet ze op hun plek en ze worden metaal. Wat je gebouwd
// hebt ligt in je Boedel, met hier een manometer per plek.
//
// De server beslist (`klassekracht/werkbank`), de tekeningen komen uit
// blauwdruk.js. Wat verdwijnt vraagt eerst om een ja: de server weigert met een
// lijst (`verdwijnt`), en pas na die ja sturen we `toch` mee.
import { api } from './api.js?v=334';
import { blauwdrukSvg, GLOED, rang, tandrad, tekenNaam, zetVerf } from './blauwdruk.js?v=3';
import { isStil, klank, loopwerk, wek, zetStil } from './werkbank-klank.js?v=4';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// CC BY 4.0 vraagt de bron erbij, overal waar de tekst staat.
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';

let _h = null, _cat = null;      // wat klassekracht.js meegeeft; de catalogus
let _plan = '', _vel = '';       // welk plan er op tafel ligt, en welk er het laatst uitrolde
let _keuze = {}, _attune = true; // wat je koos bij een wapen of harnas, per plan
let _hand = null;                // ligt er iets los dat je zelf in elkaar zet?
let _bezig = false, _speelt = false, _zoek = '', _uitleg = '', _paneel = '';
const _wijzer = new Map();       // waar elke wijzer stond, zodat hij van daar verder draait

const artificer = () => _h?.kracht()?.klassen.find(k => k.werkbank), bank = () => artificer()?.werkbank;
// Regeltekst gaat door dezelfde weergave als een statblok (met lexicon). Die kent
// geen tabellen, en een Armor of Resistance heeft er een: die tekenen we zelf.
const _tekst = (t) => (t.trim() ? window._sbMdBlokHtml?.(t.trim()) ?? esc(t) : '');
const _regels = (t) => String(t).split(/((?:^\|.*\|[ \t]*(?:\n|$))+)/m).map((s, i) => {
  if (!(i % 2)) return _tekst(s);
  const [kop, ...rij] = s.trim().split('\n').filter(r => !/^[|\s:-]+$/.test(r)).map(r => r.trim().slice(1, -1).split('|').map(c => esc(c.trim())));
  return `<table class="wb-tabel"><thead><tr>${kop.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rij.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}).join('');
const vind = (naam) => _cat?.plannen.find(p => p.naam === naam) || { naam };
const staat = (naam) => bank()?.gebouwd.find(b => b.plan === naam);
const feiten = (p) => [p.rariteit, p.attunement && 'Attunement', p.charges && `${p.charges} charges`].filter(Boolean);

// ── Het meubel ───────────────────────────────────────────────────────────────
const _wiel = (r, t, k) => `<svg class="wb-wiel ${k}" viewBox="-52 -52 104 104" aria-hidden="true"><g class="is-af bd-messing">${tandrad(0, 0, r, t)}</g></svg>`;
function _bouw() {
  if ($('wb-overlay')) return;
  zetVerf();
  const el = document.createElement('div');
  el.id = 'wb-overlay'; el.className = 'sb-overlay wb-overlay';
  el.innerHTML = `
    <div class="sb-balk">
      <button class="sb-balk-knop" id="wb-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts"><button class="sb-balk-knop sb-balk-knop--icoon" id="wb-geluid"></button>${window._helpBtn?.('werkbank') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="wb-dicht" title="Sluit de werkbank" aria-label="Sluit de werkbank">${ic('x')}</button></span>
    </div>
    <div class="wb-tafel" id="wb-tafel">
      ${_wiel(50, 20, 'wb-wiel--a')}${_wiel(50, 14, 'wb-wiel--b')}
      <i class="wb-nagel"></i><i class="wb-nagel"></i><i class="wb-nagel"></i><i class="wb-nagel"></i>
      <div class="wb-rek" id="wb-rek"></div>
      <div class="wb-vel" id="wb-vel"></div>
      <div class="wb-meters" id="wb-meters"></div>
      <div class="pc-beheer wb-beheer" id="wb-beheer">
        <div class="pc-beheer-kop"><h2>Magic Item Plans</h2>
          <input type="text" class="sb-toc-search" id="wb-zoek" aria-label="Zoek een plan" placeholder="Zoek plan…">
          <button class="sb-inhoud-dicht" id="wb-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div>
        <div class="vb-max pc-max" id="wb-max"></div>
        <div class="pc-lijst" id="wb-lijst"></div>
      </div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('wb-dicht', sluit); op('wb-geluid', () => { zetStil(!isStil()); _tekenGeluid(); klank('meter'); }); op('wb-beheer-knop', () => _beheer(!_open())); op('wb-beheer-dicht', () => _beheer(false));
  $('wb-zoek').addEventListener('input', (e) => { _zoek = e.target.value; _tekenLijst(); });
  el.addEventListener('pointerdown', wek);
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-wb]'); if (!k) return;
    const w = k.dataset.w;
    // Halverwege het bouwen kun je twee dingen: de rest laten doen, of iets anders pakken.
    if (_hand) { if (k.dataset.wb === 'rest') _hand.rest(); else if (k.dataset.wb === 'plan' && w !== _plan) { _plan = w; _hand.stop(); } return; }
    if (_speelt) return;
    ({ plan: () => _kies(w), beheer: () => _beheer(true), bouw: () => _maak(), paneel: () => { _paneel = _paneel === w ? '' : w; _tekenDoen(); },
      laad: () => _tinker('laad', { slot: Number(w) }), leeg: () => _tinker('leeg'), ombouw: () => _tinker('ombouw', { plan: w }),
      zet: () => _zet(w), los: () => _los(w), uitleg: () => { _uitleg = _uitleg === w ? '' : w; _tekenLijst(); },
      meer: () => _meer(w, 1), minder: () => _meer(w, -1) })[k.dataset.wb]?.();
  });
  el.addEventListener('change', (e) => {
    if (e.target.id === 'wb-keuze') { _keuze[_plan] = e.target.value; _vel = ''; _tekenVel(); }
    if (e.target.id === 'wb-attune') _attune = e.target.checked;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return;
    if (_open()) _beheer(false); else sluit();
  });
}
function _tekenGeluid() {
  const k = $('wb-geluid'), t = isStil() ? 'Geluid aan' : 'Geluid uit';
  k.innerHTML = ic(isStil() ? 'volume-x' : 'volume-2'); k.title = t; k.setAttribute('aria-label', t);
}
const _open = () => $('wb-beheer').classList.contains('is-open');

// ── Tekenen ──────────────────────────────────────────────────────────────────
function _teken() {
  const q = bank(); if (!q) return;
  if (!q.plannen.includes(_plan)) _plan = q.gebouwd.at(-1)?.plan || q.plannen[0] || '';
  const open = Math.max(0, q.bekend - q.plannen.length);
  const rek = $('wb-rek'), links = rek.scrollLeft;
  rek.innerHTML = q.plannen.map(n => `<button class="wb-rol${n === _plan ? ' is-op' : ''}${staat(n) ? ' is-af' : ''}" data-wb="plan" data-w="${esc(n)}" aria-pressed="${n === _plan}">${staat(n) ? '<i title="Gebouwd"></i>' : ''}<span>${esc(n)}</span></button>`).join('')
    + (open ? `<button class="wb-rol wb-rol--leeg" data-wb="beheer">${ic('plus')}<span>${open === 1 ? 'Nog 1 plan te kiezen' : `Nog ${open} plannen te kiezen`}</span></button>` : '');
  rek.scrollLeft = links;
  _tekenVel(); _tekenMeters();
}
function _tekenVel() {
  const q = bank(), vel = $('wb-vel'), p = vind(_plan), b = staat(_plan);
  if (!_plan) {
    vel.innerHTML = `<div class="wb-leeg">${blauwdrukSvg('raderwerk')}<div><p>Er ligt nog niets op tafel. Je kent ${q.bekend} plannen.</p><button class="wb-knop" data-wb="beheer">${ic('plus')} Kies je plannen</button></div></div>`;
    _vel = ''; return;
  }
  const keus = b?.keuze || _keuze[_plan] || '', teken = b?.tekening || tekenNaam(p, keus), sleutel = `${_plan}|${teken}`, vers = sleutel !== _vel; _vel = sleutel;
  const lijst = p.uit || [], lees = vel.querySelector('.wb-lees')?.scrollTop || 0;
  const elders = window.app?.bronLink ? ` <a href="${esc(window.app.bronLink(p.naam, 'Magic Item'))}" target="_blank" rel="noopener">Lees hem elders ${ic('arrow-up-right')}</a>` : '';
  vel.innerHTML = `
    <div class="wb-tekening${vers ? ' is-vers' : ''}" id="wb-tekening">${blauwdrukSvg(teken, { af: !!b, rang: rang(b?.rariteit || p.rariteit) })}${b ? stempelHtml(q.maker, b.model) : ''}<i class="wb-koker"></i></div>
    <div class="wb-tekst"><div class="wb-lees">
        <h1>${esc(b?.naam || p.naam)}</h1>
        <p class="wb-feiten">${feiten(p).map(f => `<span>${esc(f)}</span>`).join('')}</p>
        ${p.level > artificer().level ? `<p class="wb-let">${ic('flag')} vraagt Artificer level ${p.level}</p>` : ''}
        ${b ? `<p class="wb-waar">${b.bij ? `Ligt nu bij ${esc(b.bij)}` : `In je Boedel${b.attuned ? ', attuned' : ''}`}</p>` : ''}
        ${!b && p.kies ? `<label class="wb-keus"><span>${p.kies === 'armor' ? 'Welk harnas' : 'Welk wapen'}</span><select id="wb-keuze"><option value="">Kies…</option>${lijst.map(n => `<option${n === keus ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
        <div class="wb-regels" id="wb-regels">${p.desc ? _regels(p.desc) : _cat ? `<p>De tekst staat in ${esc(p.boek || 'een ander boek')}.${elders}</p>` : ''}</div>
        ${p.desc && !p.eigen ? SRD : ''}
      </div>
      <div class="wb-doen" id="wb-doen"></div></div>`;
  if (vers && !_speelt) klank('papier');
  vel.querySelector('.wb-lees').scrollTop = vers ? 0 : lees;
  vel.querySelectorAll('.wb-regels em').forEach(e => e.classList.add('sb-spellijst'));
  window.spreuken?.linkInDom?.(vel.querySelector('.wb-regels'));
  _tekenDoen();
}
/** De knoppen onder de tekst: bouwen, of (vanaf level 6) aan een voorwerp sleutelen. */
function _tekenDoen() {
  const q = bank(), p = vind(_plan), b = staat(_plan), el = $('wb-doen'); if (!el) return;
  if (!b) {
    const kies = p.kies && !_keuze[_plan], twee = q.vandaag >= 2;
    el.innerHTML = `${p.attunement && q.attunementVrij ? `<label class="wb-vink"><input type="checkbox" id="wb-attune"${_attune ? ' checked' : ''}> Meteen attunen</label>` : ''}
      ${twee ? `<p class="wb-let">${ic('flag')} al ${q.vandaag} gebouwd sinds je Long Rest</p>` : ''}
      <button class="wb-knop" data-wb="bouw"${kies || !q.party ? ' disabled' : ''}>${ic('hammer')} Bouwen</button>`;
    return;
  }
  if (!q.tinker) { el.innerHTML = ''; el.hidden = true; return; }
  const s = _h.kracht().slots || {}, vol = !b.charges || b.charges.nu >= b.charges.max, n = /^common$/i.test(b.rariteit) ? 1 : 2;
  const slots = Object.entries(s).filter(([, v]) => v.max - v.used > 0), anders = q.plannen.filter(x => !staat(x));
  const knop = (w, i, t, uit, waarom) => `<button class="wb-knop wb-knop--klein${_paneel === w ? ' is-op' : ''}" data-wb="paneel" data-w="${w}"${uit ? ` disabled title="${esc(waarom)}"` : ''}>${ic(i)} ${t}</button>`;
  const vel = { laad: `<p>Elk level van je spell slot is een charge erbij.</p><div class="wb-keuzes">${slots.map(([l, v]) => `<button data-wb="laad" data-w="${l}">Level ${l}<small>${v.max - v.used} over</small></button>`).join('')}</div>`,
    leeg: `<p>${esc(b.naam)} verdwijnt, en je krijgt een spell slot van level ${n} terug.</p><div class="wb-keuzes"><button data-wb="leeg">Trek hem leeg</button></div>`,
    ombouw: `<p>${esc(b.naam)} wordt een ander voorwerp.</p><div class="wb-keuzes">${anders.map(x => { const o = vind(x), mag = !o.kies || _keuze[x]; return `<button data-wb="${mag ? 'ombouw' : 'plan'}" data-w="${esc(x)}">${esc(x)}${o.kies ? `<small>${esc(_keuze[x] || (o.kies === 'armor' ? 'kies eerst een harnas' : 'kies eerst een wapen'))}</small>` : ''}</button>`; }).join('')}</div>` }[_paneel];
  el.innerHTML = `${vel ? `<div class="wb-paneel">${vel}</div>` : ''}
    ${b.charges ? knop('laad', 'zap', 'Opladen', vol || !slots.length, vol ? 'Zit al vol' : 'Geen spell slot over') : ''}
    ${knop('leeg', 'droplet', 'Leegtrekken', !q.tinker.leeg || !s[n]?.used, q.tinker.leeg ? `Je hebt geen verbruikte spell slot van level ${n}` : 'Kan weer na een Long Rest')}
    ${knop('ombouw', 'refresh-cw', 'Ombouwen', !q.tinker.ombouw || !anders.length, q.tinker.ombouw ? 'Al je plannen staan er al' : 'Kan weer na een Long Rest')}`;
}
// Een manometer: de wijzer staat op de charges, of op vol als er geen zijn.
const HOEK = 122, _graad = (f) => -HOEK + 2 * HOEK * f;
const _schaal = Array.from({ length: 11 }, (_, i) => { const a = (_graad(i / 10) - 90) * Math.PI / 180, r = i % 5 ? 22 : 19.5; return `M${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}L${(25 * Math.cos(a)).toFixed(1)} ${(25 * Math.sin(a)).toFixed(1)}`; }).join('');
const _meter = (id) => `<svg class="wb-meter" viewBox="-34 -34 68 68" aria-hidden="true"><circle class="wb-meter-rand" r="32"/><circle class="wb-meter-plaat" r="27.5"/><path class="wb-meter-schaal" d="${_schaal}"/><path class="wb-meter-wijzer" data-id="${esc(id)}" d="M-2 6L0 -22L2 6Z"/><circle class="wb-meter-as" r="3.4"/></svg>`;
function _tekenMeters() {
  const q = bank(), leeg = Math.max(0, q.max - q.gebouwd.length), el = $('wb-meters'), links = el.scrollLeft;
  el.innerHTML = q.gebouwd.map(b => `<button class="wb-plek${b.plan === _plan ? ' is-op' : ''}" data-wb="plan" data-w="${esc(b.plan)}">${_meter(b.id)}<span><b>${esc(b.naam)}</b><small>${b.charges ? `${b.charges.nu} van ${b.charges.max} charges` : b.bij ? `bij ${esc(b.bij)}` : 'op druk'}</small></span></button>`).join('')
    + Array.from({ length: leeg }, (_, i) => `<div class="wb-plek wb-plek--leeg">${_meter(`leeg${i}`)}<span><b>Vrij</b></span></div>`).join('');
  el.scrollLeft = links;
  // Op een telefoon passen ze niet allemaal: de meter van wat er op tafel ligt hoort in beeld.
  const op = el.querySelector('.is-op')?.getBoundingClientRect(), bak = el.getBoundingClientRect();
  if (op && (op.left < bak.left || op.right > bak.right)) el.scrollLeft += op.left - bak.left - (bak.width - op.width) / 2;
  let draait = false;
  for (const w of el.querySelectorAll('.wb-meter-wijzer')) {
    const b = q.gebouwd.find(x => x.id === w.dataset.id), naar = _graad(!b ? 0 : b.charges ? b.charges.nu / b.charges.max : .86), van = _wijzer.get(w.dataset.id) ?? _graad(0);
    w.style.transform = `rotate(${naar}deg)`; _wijzer.set(w.dataset.id, naar);
    if (van !== naar) draait = true;
    if (van !== naar && !rustig()) w.animate([{ transform: `rotate(${van}deg)` }, { transform: `rotate(${naar + (naar > van ? 14 : -10)}deg)`, offset: .55 }, { transform: `rotate(${naar - 5}deg)`, offset: .78 }, { transform: `rotate(${naar}deg)` }], { duration: 1100, easing: 'ease-out' });
  }
  if (draait) klank('meter');
  for (const id of _wijzer.keys()) if (!el.querySelector(`[data-id="${CSS.escape(id)}"]`)) _wijzer.delete(id);
}
function _kies(naam) { _plan = naam; _paneel = ''; if (_open()) _beheer(false); _teken(); $('wb-rek').querySelector('.is-op')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: rustig() ? 'auto' : 'smooth' }); }

// ── Beheer ───────────────────────────────────────────────────────────────────
function _beheer(aan) {
  if (aan === _open() || _speelt) return;
  $('wb-beheer').classList.toggle('is-open', aan); $('wb-beheer-knop').classList.toggle('active', aan);
  if (aan) { _zoek = ''; $('wb-zoek').value = ''; _tekenLijst(); } else _teken();
}
function _tekenLijst() {
  const q = bank(), l = artificer()?.level; if (!q) return;
  const teller = (k, t, n, regel, extra) => `<div class="vb-teller"><span>${t}</span><button data-wb="minder" data-w="${k}" aria-label="${t} omlaag">${ic('minus')}</button><b>${n}</b><button data-wb="meer" data-w="${k}" aria-label="${t} omhoog">${ic('plus')}</button>${extra ? `<i>regel: ${regel}</i>` : ''}</div>`;
  $('wb-max').innerHTML = teller('plannen', 'Plannen', q.bekend, q.regel.plannen, q.meer.plannen) + teller('items', 'Voorwerpen', q.max, q.regel.items, q.meer.items) + `<div class="vb-teller"><em>${q.plannen.length} gekozen</em></div>`;
  const z = plat(_zoek.trim()), past = (p) => !z || plat(`${p.naam} ${p.rariteit || ''} ${p.groep || ''}`).includes(z);
  const rij = (p) => {
    const ken = q.plannen.includes(p.naam), ver = p.level > l, uit = _uitleg === p.naam;
    const klein = [ver ? `vanaf level ${p.level}` : '', ...feiten(p), p.eigen ? 'van deze campagne' : '', staat(p.naam) ? 'gebouwd' : ''].filter(Boolean).join(' · ');
    return `<div class="pc-rij${ken ? ' is-ken' : ''}${ver && !ken ? ' is-ver' : ''}">
      <button class="pc-rij-naam" data-wb="uitleg" data-w="${esc(p.naam)}" aria-expanded="${uit}"><b>${esc(p.naam)}</b><small>${esc(klein)}</small></button>
      <button class="vb-dier-zet" data-wb="${ken ? 'los' : 'zet'}" data-w="${esc(p.naam)}" aria-pressed="${ken}" title="${ken ? 'Vergeet' : 'Leer'}" aria-label="${ken ? 'Vergeet' : 'Leer'} ${esc(p.naam)}">${ic(ken ? 'check' : 'plus')}</button>
      ${uit ? `<div class="pc-uitleg">${p.desc ? _regels(p.desc) : `<p>Alleen de naam en de getallen zijn bekend; de tekst staat in ${esc(p.boek || 'een ander boek')}.</p>`}</div>` : ''}</div>`;
  };
  const vrij = (_cat?.plannen || []).filter(p => past(p) && !q.plannen.includes(p.naam)), mijn = q.plannen.map(vind).filter(past);
  const niveaus = [...new Set(vrij.map(p => p.level || 2))].sort((a, b) => a - b).flatMap(n => { const hier = vrij.filter(p => (p.level || 2) === n), groepen = [...new Set(hier.map(p => p.groep || ''))].sort((a, b) => !!a - !!b || a.localeCompare(b));
    return groepen.map(g => [g ? `Level ${n}: ${g}` : `Level ${n}`, hier.filter(p => (p.groep || '') === g)]); });
  $('wb-lijst').innerHTML = !vrij.length && !mijn.length ? '<p class="sb-toc-empty">Geen plan gevonden.</p>'
    : [['Jouw plannen', mijn], ...niveaus].filter(([, r]) => r.length).map(([kop, r]) => `<section><h3>${esc(kop)}</h3><div class="pc-rijen">${r.map(rij).join('')}</div></section>`).join('') + SRD;
}

// ── Doen ─────────────────────────────────────────────────────────────────────
async function _doe(f) {
  if (_bezig) return; _bezig = true;
  try { await f(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; }
}
/** Stuur iets op; verdwijnt er iets door, dan vraagt de server eerst om een ja. Null = toch maar niet. */
async function _stuur(weg, doe, wat) {
  const pad = `/characters/${_h.id}/klassekracht/werkbank${weg}`;
  _h.eigenKlik?.();
  try { await api[doe](pad, wat); } catch (e) {
    const v = e?.data?.verdwijnt; if (!v) throw e;
    if (!window.confirm(`${v.join(' en ')} verdwijnt hierdoor, ook als iemand anders hem draagt. Doorgaan?`)) return null;
    _h.eigenKlik?.(); await api[doe](pad, { ...wat, toch: true });
  }
  await _h.ververs(); return true;
}
/** Mag dit? De server loopt alles na zonder iets te bewaren. Geeft terug wat je straks echt opstuurt. */
async function _vraag(weg, wat) {
  const pad = `/characters/${_h.id}/klassekracht/werkbank${weg}`;
  try { await api.post(pad, { ...wat, proef: true }); return wat; } catch (e) {
    const v = e?.data?.verdwijnt; if (!v) throw e;
    return window.confirm(`${v.join(' en ')} verdwijnt zodra dit af is, ook als iemand anders hem draagt. Doorgaan?`) ? { ...wat, toch: true } : null;
  }
}
const _zet = (naam) => _doe(async () => {
  const q = bank();
  if (q.plannen.length >= q.bekend) { window._showToast?.(`Je kent er ${q.bekend}. Vergeet er eerst een, of zet het aantal hoger.`); return; }
  if (await _stuur('', 'put', { plannen: [...q.plannen, naam] })) { _plan = naam; _uitleg = ''; _tekenLijst(); }
});
const _los = (naam) => _doe(async () => { if (await _stuur('', 'put', { plannen: bank().plannen.filter(n => n !== naam) })) { _uitleg = ''; _tekenLijst(); } });
const _meer = (k, d) => _doe(async () => { const m = bank().meer; await _stuur('', 'put', { meer: { ...m, [k]: m[k] + d } }); _tekenLijst(); });
const _maak = () => _doe(async () => {
  const plan = _plan, keuze = _keuze[plan] || '';
  _speelt = true;
  try {
    // Eerst vragen of het mag, dan bouwen, en pas als alles op zijn plek zit telt het.
    const wat = await _vraag('/bouw', { plan, keuze, attune: _attune }); if (!wat) return;
    const el = $('wb-tekening'), g = rang(vind(plan).rariteit);
    el.innerHTML = blauwdrukSvg(tekenNaam(vind(plan), keuze), { rang: g });
    if (!await _zelf(el)) { window._showToast?.('Nog niet af: er is niets gebouwd'); return; }
    if (!await _stuur('/bouw', 'post', wat)) return;
    $('wb-tafel').classList.add('is-bezig'); _tekenMeters();
    const b = staat(plan); await _afronden(el, { rang: g, maker: bank().maker, model: b?.model });
  } finally { _speelt = false; $('wb-vel').classList.remove('is-bouwt'); $('wb-tafel').classList.remove('is-bezig'); _teken(); }
});
const _tinker = (wat, extra = {}) => _doe(async () => {
  const b = staat(_plan), doel = extra.plan || '', keuze = _keuze[doel] || '';
  _speelt = true;
  try {
    if (!await _stuur('/tinker', 'post', { wat, id: b.id, ...extra, keuze, attune: b.attuned })) return;
    const el = $('wb-tekening'); _paneel = '';
    $('wb-tafel').classList.add('is-bezig');
    if (wat === 'laad') { _tekenMeters(); await laadFilm(el); }
    if (wat === 'leeg') { _tekenMeters(); await leegFilm(el); }
    if (wat === 'ombouw') { const n = staat(doel), g = rang(n?.rariteit); await ombouwFilm(el, blauwdrukSvg(tekenNaam(vind(doel), keuze), { rang: g }), { rang: g, maker: bank().maker, model: n?.model }); _plan = doel; _vel = `${doel}|${tekenNaam(vind(doel), keuze)}`; }
  } finally { _speelt = false; $('wb-tafel').classList.remove('is-bezig'); _teken(); }
});

// ── De films ─────────────────────────────────────────────────────────────────
// Drie bewegingen op dezelfde losse onderdelen. `is-los` zet een onderdeel op
// zijn plek buiten het voorwerp (de css kent de afstand uit --dx en --dy),
// `is-af` geeft het zijn materiaal. Ze werken op elk element met een tekening
// erin, dus de werkbank en het tafelscherm delen ze.
const _delen = (el) => [...el.querySelectorAll('.bd-deel')];
const _mat = (d) => [...d.classList].find(k => MAT_KLAS.test(k))?.slice(3), MAT_KLAS = /^bd-(?!deel$)/;
// Een tekening in een vak met `data-stil` beweegt wel, maar klinkt niet.
const _klank = (el, soort, wat) => { if (!el.closest('[data-stil]')) klank(soort, wat); };
const _loop = (el) => (el.closest('[data-stil]') ? () => {} : loopwerk());
function _stoom(el, aantal = 14, kracht = 1) {
  if (rustig()) return;
  const w = document.createElement('div'); w.className = 'wb-stoom';
  w.innerHTML = Array.from({ length: aantal }, (_, i) => { const h = i / aantal * Math.PI * 2; return `<i style="--x:${(Math.cos(h) * 34 * kracht).toFixed(1)}cqw;--y:${(Math.sin(h) * 20 * kracht - 12).toFixed(1)}cqw;--s:${(1.6 + (i * 7 % 5) * .3).toFixed(1)};--t:${i * 37 % 160}ms"></i>`; }).join('');
  el.append(w); setTimeout(() => w.remove(), 2200);
}
const _klap = (el) => { if (!rustig()) el.animate([{ transform: 'none' }, { transform: 'translateY(7px)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 300 }); };
// De stempel van de maker is gewone tekst in de hoek en geen deel van de
// tekening: zo blijft hij op een telefoon even groot.
export const stempelHtml = (maker, model, klas = '') => (maker ? `<div class="wb-stempel ${klas}"><b>${esc(maker)}</b>${model ? `<span>Model ${esc(model)}</span>` : ''}</div>` : '');
/** Licht dat uit het voorwerp springt: meer en in de eigen kleur naarmate het zeldzamer is. */
function _glans(el, g) {
  if (rustig() || !g) return;
  const w = document.createElement('div'); w.className = 'wb-glans'; w.style.setProperty('--gloed', GLOED[g]);
  w.innerHTML = '<u></u>' + Array.from({ length: 6 + g * 8 }, (_, i) => { const h = i * 2.4, r = 16 + (i * 13 % 27) + g * 2; return `<i style="--x:${(Math.cos(h) * r).toFixed(1)}cqw;--y:${(Math.sin(h) * r * .8).toFixed(1)}cqw;--s:${(.6 + (i * 7 % 5) * .25).toFixed(2)};--t:${i * 41 % 420}ms"></i>`; }).join('');
  el.append(w); setTimeout(() => w.remove(), 2400);
}
/** Alles zit erop: de klap, het licht van zijn zeldzaamheid, en dan je stempel. */
async function _afronden(el, { rang: g = 0, maker = '', model = '' } = {}) {
  const svg = el.querySelector('svg'); if (svg) svg.style.scale = '';
  _klank(el, 'klap', { rang: g });
  if (!rustig()) { _klap(el); _stoom(el); _glans(el, g); el.style.setProperty('--gloed', GLOED[g] || '#ffd98a'); el.classList.add('is-klaar'); await wacht(g > 1 ? 1500 : 1100); el.classList.remove('is-klaar'); }
  if (!maker || !el.isConnected) return;
  el.insertAdjacentHTML('beforeend', stempelHtml(maker, model, 'is-neer')); await wacht(rustig() ? 0 : 170);
  _klank(el, 'stempel'); await wacht(rustig() ? 0 : 750);
}
const _plek = (d) => [parseFloat(d.style.getPropertyValue('--dx')) || 0, parseFloat(d.style.getPropertyValue('--dy')) || 0];
// Hoe groot één eenheid van de tekening nu op het scherm is, en waar haar midden ligt.
const _maat = (svg) => { const b = svg.getBoundingClientRect(); return { s: Math.min(b.width / 356, b.height / 248) || 1, x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** Krimp de tekening net genoeg om elk los onderdeel binnen het vel te houden. */
function _passend(el) {
  const svg = el.querySelector('svg'), { s } = _maat(svg); let x = 1, y = 1;
  for (const d of _delen(el)) { const b = d.getBBox(), [dx, dy] = _plek(d), [bw, bh] = _scheef(b, parseFloat(d.style.getPropertyValue('--draai')) || 0); x = Math.max(x, Math.abs(b.x + b.width / 2 + dx) + bw); y = Math.max(y, Math.abs(b.y + b.height / 2 + dy) + bh); }
  svg.style.scale = Math.min(1, el.clientWidth / 2 / (x + 2) / s, el.clientHeight / 2 / (y + 2) / s).toFixed(3);
}
// Waar een onderdeel belandt is elke keer anders. We gooien voor elk een handvol
// plekken op en houden die waar het het minst op de rest ligt en ver genoeg van
// huis is. Grote delen eerst: een radertje vindt daarna altijd nog wel een gat.
const _tussen = (a, b) => a + Math.random() * (b - a);
// Een gekanteld onderdeel neemt meer ruimte in: zijn halve breedte en hoogte, scheef gemeten.
const _scheef = (b, graden) => { const c = Math.abs(Math.cos(graden * Math.PI / 180)), n = Math.abs(Math.sin(graden * Math.PI / 180)); return [(b.width * c + b.height * n) / 2 + 3, (b.width * n + b.height * c) / 2 + 3]; };
function _hussel(el) {
  const svg = el.querySelector('svg'), { s } = _maat(svg), w = Math.min(172, el.clientWidth / 2 / s - 4), h = Math.min(150, Math.max(118, el.clientHeight / 2 / s - 4)), ligt = [];
  const rij = _delen(el).filter(d => _plek(d).some(v => v)).map(d => ({ d, b: d.getBBox(), draai: _tussen(12, 38) * (Math.random() < .5 ? -1 : 1) })).sort((p, q) => q.b.width * q.b.height - p.b.width * p.b.height);
  for (const d of _delen(el)) if (!_plek(d).some(v => v)) { const b = d.getBBox(); ligt.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, bw: b.width / 2, bh: b.height / 2 }); }
  for (const { d, b, draai } of rij) {
    const [bw, bh] = _scheef(b, draai), cx = b.x + b.width / 2, cy = b.y + b.height / 2, rx = Math.max(0, w - bw), ry = Math.max(0, h - bh); let best = null;
    for (let i = 0; i < 40; i++) {
      const x = _tussen(-rx, rx), y = _tussen(-ry, ry);
      const over = ligt.reduce((n, l) => n + Math.max(0, Math.min(x + bw, l.x + l.bw) - Math.max(x - bw, l.x - l.bw)) * Math.max(0, Math.min(y + bh, l.y + l.bh) - Math.max(y - bh, l.y - l.bh)) / Math.min(4 * bw * bh, 4 * l.bw * l.bh), 0);
      const straf = over + Math.max(0, 50 - Math.hypot(x - cx, y - cy)) / 25; if (!best || straf < best.straf) best = { straf, x, y };
    }
    ligt.push({ x: best.x, y: best.y, bw, bh });
    d.style.setProperty('--dx', `${(best.x - cx).toFixed(1)}px`); d.style.setProperty('--dy', `${(best.y - cy).toFixed(1)}px`); d.style.setProperty('--draai', `${draai.toFixed(1)}deg`);
  }
}
async function _losmaken(el) {
  _klank(el, 'stoom'); el.classList.add('is-gloed'); await wacht(500); _hussel(el); _passend(el); await wacht(50);
  for (const [i, d] of _delen(el).entries()) { d.classList.add('is-los'); if (i < 5) _klank(el, 'los', { mat: _mat(d) }); await wacht(45); }
  await wacht(520);
}
async function _erop(el, d, i) {
  d.style.transition = d.style.transform = ''; d.classList.remove('is-los'); await wacht(150);
  d.classList.add('is-af'); _klank(el, 'deel', { mat: _mat(d), i });
}

// ── Zelf bouwen ──────────────────────────────────────────────────────────────
// De onderdelen liggen los en jij zet ze erin, in welke volgorde je wilt: tikken
// of slepen. Een onderdeel is op een telefoon soms maar een paar millimeter, dus
// we pakken wat het dichtst bij je vinger ligt in plaats van wat je precies raakt.
// Belooft `true` als alles erop zit, `false` als je ermee ophield.
async function _zelf(el) {
  if (rustig()) { _delen(el).forEach(d => d.classList.add('is-af')); return true; }
  const doen = $('wb-doen'), vel = el.closest('.wb-vel'); if (doen) doen.innerHTML = '';
  vel?.classList.add('is-bouwt'); el.classList.remove('is-vers');   // het uitrollen laat een snijrand achter
  let af; const klaar = new Promise(ok => { af = ok; });
  const los = new Set(_delen(el)), svg = el.querySelector('svg'); let n = 0, sleep = null, alles = false; const uit = new AbortController();
  const tel = () => { const t = doen?.querySelector('.wb-nog'); if (t) t.textContent = los.size === 1 ? 'Nog 1 deel' : `Nog ${los.size} delen`; };
  const zet = async (d) => {
    if (!los.delete(d)) return;
    d.removeAttribute('tabindex'); d._spook?.remove(); tel();
    await _erop(el, d, n++); d.classList.add('is-klik'); setTimeout(() => d.classList.remove('is-klik'), 380);
    if (!los.size) { if (doen) doen.innerHTML = ''; await wacht(320); af(true); }
  };
  _hand = {
    stop: () => af(false),
    rest: async () => {
      if (alles) return; alles = true; doen?.querySelector('[data-wb=rest]')?.setAttribute('disabled', '');
      const stil = _loop(el); try { for (const d of [...los]) { if (!el.isConnected || !_hand) return; await zet(d); await wacht(130); } } finally { stil(); }
    },
  };
  const punt = (e) => { const m = _maat(svg); return { x: (e.clientX - m.x) / m.s, y: (e.clientY - m.y) / m.s }; };
  const naast = (p) => {
    let best = null, ver = 45;
    for (const d of los) {
      const b = d.getBBox(), [dx, dy] = _plek(d), h = -(parseFloat(d.style.getPropertyValue('--draai')) || 0) * Math.PI / 180;
      // Draai je vinger terug om het midden van het onderdeel, dan is de rest weer een gewone rechthoek.
      const mx = b.x + b.width / 2, my = b.y + b.height / 2, ax = p.x - dx - mx, ay = p.y - dy - my, x = mx + ax * Math.cos(h) - ay * Math.sin(h), y = my + ax * Math.sin(h) + ay * Math.cos(h);
      const a = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height));
      // Lig je binnen twee tegelijk, dan bedoel je waarschijnlijk de kleinste.
      const s = a + Math.min(b.width * b.height, 40000) / 4000; if (a < 45 && s < ver) { ver = s; best = d; }
    }
    return best;
  };
  const neer = (e) => {
    if (alles || sleep || e.button) return;
    const raak = e.target.closest?.('.bd-deel'), p = punt(e), d = los.has(raak) ? raak : naast(p); if (!d) return;
    e.preventDefault(); sleep = { d, p, id: e.pointerId, x: e.clientX, y: e.clientY, ver: false, los: _plek(d) }; try { el.setPointerCapture(e.pointerId); } catch { /* dan volgt hij alleen binnen de tekening */ }
  };
  const mee = (e) => {
    if (sleep?.id !== e.pointerId) return;
    if (!sleep.ver) { if (Math.hypot(e.clientX - sleep.x, e.clientY - sleep.y) < 8) return; sleep.ver = true; sleep.d.classList.add('is-vast'); sleep.d.style.transition = 'none'; _klank(el, 'los', { mat: _mat(sleep.d) }); }
    const p = punt(e); sleep.nu = [sleep.los[0] + p.x - sleep.p.x, sleep.los[1] + p.y - sleep.p.y];
    // Hoe dichter bij huis, hoe rechter hij komt te staan.
    const recht = Math.min(1, Math.hypot(...sleep.nu) / (Math.hypot(...sleep.los) || 1));
    sleep.d.style.transform = `translate(${sleep.nu[0]}px, ${sleep.nu[1]}px) rotate(calc(var(--draai, 0deg) * ${recht.toFixed(2)}))`;
    sleep.d._spook?.classList.toggle('is-raak', Math.hypot(...sleep.nu) < 30);
  };
  const op = (e) => {
    if (sleep?.id !== e.pointerId) return;
    const { d, ver, nu } = sleep; sleep = null; d.classList.remove('is-vast'); d._spook?.classList.remove('is-raak');
    if (e.type === 'pointerup' && (!ver || Math.hypot(...nu) < 30)) { void d.getBoundingClientRect(); return zet(d); }
    d.style.transition = d.style.transform = '';   // te ver: hij zweeft terug naar waar hij lag
  };
  const toets = (e) => {
    const d = e.target.closest?.('.bd-deel'); if (alles || !los.has(d) || !['Enter', ' '].includes(e.key)) return;
    e.preventDefault(); const rij = [...los], volgende = rij[(rij.indexOf(d) + 1) % rij.length]; zet(d); if (volgende !== d) volgende.focus(); else doen?.querySelector('button')?.focus();
  };
  const begin = async () => {
    await _losmaken(el); if (!_hand || !el.isConnected) return;
    const eerste = _delen(el)[0];
    for (const [i, d] of [...los].entries()) {
      const s = d.cloneNode(true); s.setAttribute('class', 'bd-spook'); s.removeAttribute('style'); eerste.before(s); d._spook = s;
      d.setAttribute('tabindex', '0'); d.setAttribute('role', 'button'); d.setAttribute('aria-label', `Onderdeel ${i + 1}, ${_mat(d)}: zet op zijn plek`);
    }
    el.classList.add('is-zelf');
    if (doen) { doen.innerHTML = `<p class="wb-nog" aria-live="polite"></p><button class="wb-knop" data-wb="rest">${ic('cog')} Bouw de rest</button>`; tel(); }
    for (const [t, f] of Object.entries({ pointerdown: neer, pointermove: mee, pointerup: op, pointercancel: op, keydown: toets })) el.addEventListener(t, f, { signal: uit.signal });
    // Wat al op zijn plek ligt is het begin: daar bouw je omheen.
    for (const d of [...los]) if (_plek(d).every(v => !v)) await zet(d);
  };
  begin().catch(() => af(false));
  try { return await klaar; } finally { _hand = null; uit.abort(); el.classList.remove('is-gloed'); el.classList.remove('is-zelf'); }
}
async function _inElkaar(el, wat) {
  const stop = _loop(el);
  try {
    for (const [i, d] of _delen(el).entries()) {
      if (!el.isConnected) return;
      await _erop(el, d, i); await wacht(130);
    }
    await wacht(160);
  } finally { stop(); }
  await _afronden(el, wat);
}
/** Bouwen: de lijnen lichten op, alles schuift los en valt dan in elkaar. */
export async function bouwFilm(el, svg, wat) {
  if (svg) el.innerHTML = svg;
  if (rustig()) { _delen(el).forEach(d => d.classList.add('is-af')); return _afronden(el, wat); }
  await _losmaken(el); await _inElkaar(el, wat); el.classList.remove('is-gloed');
}
/** Opladen: een vonk door elk onderdeel. */
export async function laadFilm(el) {
  _klank(el, 'laad'); if (rustig()) return;
  for (const [i, d] of _delen(el).entries()) { d.classList.add('is-vonk'); _klank(el, 'vonk', { i }); await wacht(90); }
  await wacht(620); _delen(el).forEach(d => d.classList.remove('is-vonk'));
}
/** Leegtrekken: de kleur loopt eruit, de stoom ook, en er blijft een tekening over. */
export async function leegFilm(el) {
  el.querySelector('.wb-stempel')?.classList.add('is-weg');
  _klank(el, 'leeg'); if (rustig()) { _delen(el).forEach(d => d.classList.remove('is-af')); return; }
  _stoom(el, 10, .7);
  for (const d of _delen(el).reverse()) { d.classList.remove('is-af'); d.classList.add('is-los'); _klank(el, 'los', { mat: _mat(d) }); await wacht(130); }
  await wacht(450); _delen(el).forEach(d => d.classList.remove('is-los')); await wacht(600);
}
/** Ombouwen: het oude valt uit elkaar, en uit dezelfde wolk komt het nieuwe samen. */
export async function ombouwFilm(el, svg, wat) {
  if (rustig()) { el.innerHTML = svg; _delen(el).forEach(d => d.classList.add('is-af')); return _afronden(el, wat); }
  el.querySelector('.wb-stempel')?.classList.add('is-weg');
  _klank(el, 'stoom');
  for (const d of _delen(el)) { d.classList.add('is-los'); _klank(el, 'los', { mat: _mat(d) }); await wacht(70); }
  await wacht(420); _stoom(el, 16, .8); el.classList.add('is-om'); await wacht(380);
  el.innerHTML = svg; _hussel(el); _passend(el); _delen(el).forEach(d => d.classList.add('is-los')); _stoom(el, 12, .6);
  void el.offsetWidth; el.classList.remove('is-om'); await wacht(520); await _inElkaar(el, wat);
}

// ── Het tafelscherm ──────────────────────────────────────────────────────────
/** Hetzelfde moment voor de hele tafel, met eronder van wie het is. */
export async function moment(d) {
  zetVerf(); document.getElementById('kk-moment')?.remove();
  const b = d.blauwdruk, ov = document.createElement('div'), begin = b.wat === 'ombouw' ? b.was : b.naam, g = rang(b.rariteit), wat = { rang: g, maker: b.maker, model: b.model };
  ov.id = 'kk-moment'; ov.className = 'kk-moment wb-moment';
  ov.innerHTML = `<div class="wb-moment-vel"><div class="wb-tekening">${blauwdrukSvg(begin, { af: b.wat !== 'bouw', rang: b.wat === 'ombouw' ? rang(b.wasRariteit) : g })}${['laad', 'leeg'].includes(b.wat) ? stempelHtml(b.maker, b.model) : ''}</div></div>
    <div class="wb-moment-tekst"><b>${esc(d.woord)}</b><span>${esc(d.naam)}${d.tekst ? ` · ${esc(d.tekst)}` : ''}</span></div>`;
  document.body.append(ov); void ov.offsetWidth; ov.classList.add('is-aan');
  const el = ov.querySelector('.wb-tekening');
  await wacht(rustig() ? 0 : 900);
  await ({ bouw: () => bouwFilm(el, '', wat), laad: () => laadFilm(el), leeg: () => leegFilm(el), ombouw: () => ombouwFilm(el, blauwdrukSvg(b.naam, { rang: g }), wat) })[b.wat]?.();
  await wacht(2200); ov.classList.add('is-weg'); setTimeout(() => ov.remove(), 900);
}
/** Een gebouwd voorwerp zonder afbeelding tekent zichzelf in de Boedel. */
window._werkbankPlaatje = (item) => {
  // Bewaart de DM het kaartje, dan gaat `werkbank` eraf; de naam zegt dan genoeg.
  const naam = item?.data?.werkbank || (/^wb_/.test(item?.id || '') ? item.name : '');
  if (!naam) return ''; zetVerf(); return blauwdrukSvg(naam, { kaal: true, af: true, klas: 'bd-plaatje', rang: rang(item.data?.rariteit) });
};

export function openen(h) {
  _h = h; if (!bank()) return;
  _bouw(); wek(); _tekenGeluid(); _uitleg = ''; _paneel = ''; _vel = ''; _plan = h.naar || ''; _wijzer.clear();
  $('wb-beheer').classList.remove('is-open'); $('wb-beheer-knop').classList.remove('active');
  const ov = $('wb-overlay'); ov.style.display = '';
  _teken(); void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
  if (!_cat) api.get('/werkbank/plannen').then(r => { _cat = r; if (!ov.classList.contains('sb-open')) return; if (_open()) _tekenLijst(); else if (!_speelt) _teken(); }).catch(() => {});
}
export function sluit() {
  const ov = $('wb-overlay'); if (!ov) return;
  _hand?.stop();
  ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  _cat = null;   // de DM kan intussen een eigen plan toevoegen
  setTimeout(() => { if (!ov.classList.contains('sb-open')) ov.style.display = 'none'; }, 420);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in iets van jezelf. */
export function bijgewerkt() {
  const ov = $('wb-overlay'); if (!ov?.classList.contains('sb-open') || _bezig || _speelt) return;
  if (!bank()) return sluit();
  if (_open()) _tekenLijst(); else if (!ov.contains(document.activeElement?.closest?.('select'))) _teken();
}
