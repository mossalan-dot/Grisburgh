// ════════════════════════════════════════════════════════════════════════════
//  HET PACT — de Eldritch Invocations van een Warlock als contract
// ════════════════════════════════════════════════════════════════════════════
// Een Wizard heeft een boek, een Druid een veldboek, en een Warlock heeft iets
// getekend. Dit is dat papier: een rol die openvalt, met bovenaan het oog van de
// patron. Elke invocation is een artikel met zijn zegel eronder.
//
// De server bewaart en telt (`klassekracht/pact`), de catalogus komt van
// `GET /pact/invocaties`. Een prerequisite houdt hier niets tegen: het contract
// schrijft hem erbij, en de tafel beslist. Wie er naar je kijkt staat in patron.js.
import { api } from './api.js?v=334';
import { handtekening } from './lettertjes.js?v=2';
import { patronVan, patronSvg, kijk, zegel } from './patron.js?v=3';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (id) => document.getElementById(id);
const rustig = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// CC BY 4.0 vraagt de bron erbij, overal waar de tekst staat.
const SRD = '<p class="pc-srd">Regeltekst uit de <a href="https://www.dndbeyond.com/srd" target="_blank" rel="noopener">SRD 5.2</a>, Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>';
const plat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const romeins = (n) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [w, t]) => { while (n >= w) { s += t; n -= w; } return s; }, '');

let _h = null;                 // wat klassekracht.js meegeeft
let _lijst = null;             // de catalogus; laadt één keer per opening
let _bezig = false, _zoek = '', _uitleg = '';
let _nieuw = [], _weg = [];    // getekend en verscheurd terwijl het beheer openlag
let _ogen = null;

const warlock = () => _h?.kracht()?.klassen.find(k => k.pact), pact = () => warlock()?.pact;
const vind = (naam) => (_lijst || []).find(o => o.naam === naam) || { naam };
/** Wat klopt er (nog) niet aan deze invocation? Leeg als alles in orde is. */
export function mist(o, level, gekozen) {
  return [o.level > level && `Warlock level ${o.level}`, o.vraagt && !gekozen.some(g => g.naam === o.vraagt) && o.vraagt].filter(Boolean);
}

// ── Het papier ──────────────────────────────────────────────────────────────
function _bouw() {
  if ($('pc-overlay')) return;
  const el = document.createElement('div');
  el.id = 'pc-overlay'; el.className = 'sb-overlay pc-overlay';
  el.innerHTML = `
    <div class="pc-mist" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="sb-balk">
      <button class="sb-balk-knop" id="pc-beheer-knop">${ic('settings')} Beheer</button>
      <span class="sb-balk-rechts">${window._helpBtn?.('pact') || ''}
        <button class="sb-balk-knop sb-balk-knop--icoon" id="pc-dicht" title="Sluit het pact" aria-label="Sluit het pact">${ic('x')}</button></span>
    </div>
    <div class="pc-rol" id="pc-rol">
      <div class="pc-stok"></div>
      <div class="pc-vel"><div class="pc-lees" id="pc-lees"></div>
        <div class="pc-beheer" id="pc-beheer">
          <div class="pc-beheer-kop"><h2>Eldritch Invocations</h2>
            <input type="text" class="sb-toc-search" id="pc-zoek" aria-label="Zoek een invocation" placeholder="Zoek invocation…">
            <button class="sb-inhoud-dicht" id="pc-beheer-dicht" title="Sluiten" aria-label="Sluit het beheer">${ic('x')}</button></div>
          <div class="vb-max pc-max" id="pc-max"></div>
          <div class="pc-lijst" id="pc-lijst"></div>
        </div></div>
      <div class="pc-stok pc-stok--onder"></div>
    </div>`;
  document.body.append(el);
  const op = (id, f) => $(id).addEventListener('click', f);
  op('pc-dicht', sluit); op('pc-beheer-knop', () => _beheer(!_open())); op('pc-beheer-dicht', () => _beheer(false));
  $('pc-zoek').addEventListener('input', (e) => { _zoek = e.target.value; _tekenLijst(); });
  el.addEventListener('click', (e) => {
    if (e.target === el) return sluit();
    const k = e.target.closest('[data-pc]'); if (!k) return;
    const w = k.dataset.w;
    ({ open: () => _beheer(true), zet: () => _zet(w), los: () => _los(Number(w)), uitleg: () => { _uitleg = _uitleg === w ? '' : w; _tekenLijst(); },
      meer: () => _meer(1), minder: () => _meer(-1) })[k.dataset.pc]?.();
  });
  // Wat je er zelf bij schrijft (welke cantrip, welk wapen) bewaart zodra je het veld verlaat.
  el.addEventListener('change', (e) => { if (e.target.matches('[data-keuze]')) _keuze(Number(e.target.dataset.keuze), e.target.value); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !el.classList.contains('sb-open') || $('modal-overlay')?.classList.contains('active')) return;
    if (_open()) _beheer(false); else sluit();
  });
}
const _open = () => $('pc-beheer').classList.contains('is-open');

const _artikel = (g, i, extra = '') => {
  const o = vind(g.naam), m = mist(o, warlock().level, pact().gekozen), p = patronVan(pact().patron);
  return `<article class="pc-artikel${extra}" data-naam="${esc(g.naam)}">
    <div class="pc-nummer">${romeins(i + 1)}</div>
    <div class="pc-tekst"><h3>${esc(g.naam)}</h3>
      ${m.length ? `<p class="pc-mist-eis">${ic('flag')} vraagt ${m.map(esc).join(' en ')}</p>` : ''}
      ${o.keuze ? `<label class="pc-keuze"><span>${esc(o.keuze)}</span><input type="text" data-keuze="${i}" maxlength="80" value="${esc(g.keuze || '')}" placeholder="…"></label>` : ''}
      <div class="pc-regels">${o.desc ? (window._sbMdBlokHtml?.(o.desc) ?? esc(o.desc)) : `<p class="pc-elders">Uit ${esc(o.boek || 'een ander boek')}. ${window.app?.bronLink ? `<a href="${esc(window.app.bronLink(g.naam, 'Eldritch Invocation'))}" target="_blank" rel="noopener">Lees hem elders ${ic('arrow-up-right')}</a>` : ''}</p>`}</div>
    </div>${zegel(p)}</article>`;
};

function _teken() {
  const w = warlock(), q = pact(); if (!q) return;
  const p = patronVan(q.patron), wie = _h.naam() || 'de Warlock', open = Math.max(0, q.bekend - q.gekozen.length);
  const ov = $('pc-overlay'); ov.style.setProperty('--lak', p.lak); ov.style.setProperty('--gloed', p.gloed);
  $('pc-lees').innerHTML = `
    <header class="pc-kop">${patronSvg(p, 'pc-oog')}
      <h1>Het Pact</h1>
      <p class="pc-tussen">tussen <b>${esc(wie)}</b> en <b>${p.naam ? `de ${esc(p.naam)}` : 'een macht zonder naam'}</b></p>
      ${q.slots ? `<div class="pc-slots" title="Pact Magic: ${q.slots.over} van ${q.slots.max} spell slots over">${Array.from({ length: q.slots.max }, (_, i) => `<i class="${i < q.slots.over ? 'is-over' : ''}"></i>`).join('')}<span>Pact Magic, level ${q.slots.niveau}</span></div>` : ''}
    </header>
    ${q.gekozen.map((g, i) => _artikel(g, i)).join('')}
    ${Array.from({ length: open }, (_, i) => `<button class="pc-leeg" data-pc="open"><span class="pc-nummer">${romeins(q.gekozen.length + i + 1)}</span><i></i><b>Nog te tekenen</b></button>`).join('')}
    <footer class="pc-onder"><div>${handtekening(w.lettertjes?.hand) || `<span class="pc-hand">${esc(wie)}</span>`}<small>De Warlock, level ${w.level}</small></div>${zegel(p)}</footer>${SRD}`;
  const lees = $('pc-lees');
  // Een spreuk in de tekst staat cursief; die wordt een knop naar het spreukenboek.
  lees.querySelectorAll('.pc-regels em').forEach(e => e.classList.add('sb-spellijst'));
  window.spreuken?.linkInDom?.(lees);
  _ogen?.stop(); _ogen = kijk(lees);
}

// ── Beheer ───────────────────────────────────────────────────────────────────
function _beheer(aan) {
  if (aan === _open()) return;
  $('pc-beheer').classList.toggle('is-open', aan); $('pc-beheer-knop').classList.toggle('active', aan);
  if (aan) { _nieuw = []; _weg = []; _zoek = ''; $('pc-zoek').value = ''; _tekenLijst(); } else _tekenen();
}
function _tekenLijst() {
  const q = pact(), w = warlock(); if (!q) return;
  $('pc-max').innerHTML = `<div class="vb-teller"><span>Invocations</span>
    <button data-pc="minder" aria-label="Aantal omlaag">${ic('minus')}</button><b>${q.bekend}</b><button data-pc="meer" aria-label="Aantal omhoog">${ic('plus')}</button>
    ${q.meer ? `<i>regel: ${q.regel}</i>` : ''}<em>${q.gekozen.length} getekend</em></div>`;
  const past = (naam) => !_zoek.trim() || plat(naam).includes(plat(_zoek.trim()));
  const rij = (o, i = -1) => {
    const ken = i >= 0, g = ken ? q.gekozen[i] : null, m = mist(o, w.level, q.gekozen), sleutel = ken ? `${i}` : o.naam, uit = _uitleg === sleutel;
    const klein = [ken ? g.keuze : '', m.length ? `vraagt ${m.join(' en ')}` : '', !ken && o.meermaals && q.gekozen.some(x => x.naam === o.naam) ? 'mag vaker' : '', o.eigen ? 'van deze campagne' : ''].filter(Boolean).join(' · ');
    return `<div class="pc-rij${ken ? ' is-ken' : ''}${m.length && !ken ? ' is-ver' : ''}">
      <button class="pc-rij-naam" data-pc="uitleg" data-w="${esc(sleutel)}" aria-expanded="${uit}"><b>${esc(o.naam)}</b>${klein ? `<small>${esc(klein)}</small>` : ''}</button>
      <button class="vb-dier-zet" data-pc="${ken ? 'los' : 'zet'}" data-w="${esc(sleutel)}" aria-pressed="${ken}" title="${ken ? 'Verbreek' : 'Teken'}" aria-label="${ken ? 'Verbreek' : 'Teken'} ${esc(o.naam)}">${ic(ken ? 'check' : 'plus')}</button>
      ${uit ? `<div class="pc-uitleg">${o.desc ? (window._sbMdBlokHtml?.(o.desc) ?? esc(o.desc)) : `<p>Alleen de naam is bekend; de tekst staat in ${esc(o.boek || 'een ander boek')}.</p>`}</div>` : ''}</div>`;
  };
  const vrij = (_lijst || []).filter(o => past(o.naam) && (o.meermaals || !q.gekozen.some(g => g.naam === o.naam)));
  const nu = vrij.filter(o => !o.boek && !mist(o, w.level, q.gekozen).length), ver = vrij.filter(o => !o.boek && mist(o, w.level, q.gekozen).length).sort((a, b) => (a.level || 0) - (b.level || 0));
  const boeken = [...new Set(vrij.filter(o => o.boek).map(o => o.boek))];
  $('pc-lijst').innerHTML = !vrij.length && !q.gekozen.some(g => past(g.naam)) ? '<p class="sb-toc-empty">Geen invocation gevonden.</p>' : [
    ['In je pact', q.gekozen.map((g, i) => [vind(g.naam), i]).filter(([o]) => past(o.naam))],
    ['Klaar om te tekenen', nu.map(o => [o])], ['Vraagt nog iets', ver.map(o => [o])],
    ...boeken.map(b => [b, vrij.filter(o => o.boek === b).map(o => [o])]),
  ].filter(([, r]) => r.length).map(([kop, r]) => `<section><h3>${esc(kop)}</h3><div class="pc-rijen">${r.map(([o, i]) => rij(o, i)).join('')}</div></section>`).join('') + SRD;
}

// ── Doen ─────────────────────────────────────────────────────────────────────
async function _doe(f) {
  if (_bezig) return; _bezig = true;
  try { await f(); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } finally { _bezig = false; }
}
const _bewaar = async (wat) => { await api.put(`/characters/${_h.id}/klassekracht/pact`, wat); await _h.ververs(); };
const _kaal = () => pact().gekozen.map(g => ({ ...g }));
const _zet = (naam) => _doe(async () => {
  const q = pact();
  if (q.gekozen.length >= q.bekend) { window._showToast?.(`Je kent er ${q.bekend}. Verbreek er eerst een, of zet het aantal hoger.`); return; }
  await _bewaar({ invocaties: [..._kaal(), { naam }] });
  _nieuw.push(naam); _uitleg = ''; _tekenLijst();
});
const _los = (i) => _doe(async () => {
  const lijst = _kaal(), [weg] = lijst.splice(i, 1); if (!weg) return;
  await _bewaar({ invocaties: lijst });
  // Net getekend en meteen weer weg? Dan heeft er nooit iets op papier gestaan.
  const n = _nieuw.lastIndexOf(weg.naam);
  if (n >= 0) _nieuw.splice(n, 1); else _weg.push({ g: weg, i });
  _uitleg = ''; _tekenLijst();
});
const _meer = (d) => _doe(async () => { await _bewaar({ meer: { invocaties: pact().meer + d } }); _tekenLijst(); });
const _keuze = (i, tekst) => _doe(async () => {
  const lijst = _kaal(); if (!lijst[i]) return;
  lijst[i].keuze = tekst.trim(); await _bewaar({ invocaties: lijst });
});

// ── Tekenen en verbreken ────────────────────────────────────────────────────
// Het beheer gaat dicht en dan pas gebeurt het op papier: eerst verbrandt wat je
// verbrak, daarna schrijft elk nieuw artikel zichzelf en valt het zegel erop.
/** Schuif een artikel in beeld. Past het niet in zijn geheel, dan begint het bovenaan: daar staan de naam en het zegel. */
const zie = (a) => a?.scrollIntoView({ block: a.offsetHeight > $('pc-lees').clientHeight - 40 ? 'start' : 'center', behavior: rustig() ? 'auto' : 'smooth' });
const _wacht = (ms) => new Promise(ok => setTimeout(ok, ms));
async function _tekenen() {
  const weg = _weg, nieuw = _nieuw; _weg = []; _nieuw = [];
  if (rustig() || !(weg.length + nieuw.length)) return _teken();
  // Tot het zover is hangt het oude artikel er nog bij, en is het nieuwe onzichtbaar.
  _teken();
  const lees = $('pc-lees'), alle = [...lees.querySelectorAll('.pc-artikel')], vers = [], over = [...nieuw];
  for (const a of [...alle].reverse()) { const n = over.lastIndexOf(a.dataset.naam); if (n >= 0) { over.splice(n, 1); a.classList.add('pc-artikel--wacht'); vers.unshift(a); } }
  for (const { g, i } of weg) {
    const t = document.createElement('template'); t.innerHTML = _artikel(g, i).trim(); const a = t.content.firstChild;
    a.querySelector('input')?.setAttribute('disabled', ''); a.classList.add('pc-artikel--weg');
    const voor = lees.querySelectorAll('.pc-artikel:not(.pc-artikel--weg), .pc-leeg')[i] || lees.querySelector('.pc-onder'); voor.before(a);
  }
  const schrik = (a) => { const b = a.getBoundingClientRect(); _ogen?.schrik(b.x + b.width / 2, b.y + b.height / 2); };
  await _wacht(260);
  for (const a of lees.querySelectorAll('.pc-artikel--weg')) {
    if (!a.isConnected) return;
    zie(a); await _wacht(320); schrik(a); a.classList.add('is-brand'); await _wacht(1050);
    a.style.height = `${a.offsetHeight}px`; void a.offsetWidth; a.classList.add('is-as'); await _wacht(260); a.remove();
  }
  for (const a of vers) {
    if (!a.isConnected) return;
    zie(a); await _wacht(300); a.classList.add('is-schrijft'); await _wacht(1150);
    if (!a.isConnected) return;
    a.classList.add('is-zegel'); await _wacht(230); schrik(a);
    $('pc-rol').animate([{ transform: 'none' }, { transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }], { duration: 260 });
    window.soundManager?.klasseKlank?.('warlock'); await _wacht(420);
  }
}

export function openen(h) {
  _h = h; if (!pact()) return;
  _bouw(); _uitleg = ''; _nieuw = []; _weg = [];
  $('pc-beheer').classList.remove('is-open'); $('pc-beheer-knop').classList.remove('active');
  const ov = $('pc-overlay'); ov.style.display = ''; ov.classList.remove('is-dicht');
  _teken(); $('pc-lees').scrollTop = 0;
  void ov.offsetWidth; ov.classList.add('sb-open'); document.body.classList.add('sb-boek-open');
  const klaar = _lijst ? Promise.resolve() : api.get('/pact/invocaties').then(r => { _lijst = r.opties || []; if (ov.classList.contains('sb-open')) _teken(); }).catch(() => {});
  if (h.naar) klaar.then(() => setTimeout(() => zie([...$('pc-lees').querySelectorAll('.pc-artikel')].find(a => a.dataset.naam === h.naar)), rustig() ? 0 : 800));
  if (h.beheer) setTimeout(() => _beheer(true), rustig() ? 0 : 700);
}
export function sluit() {
  const ov = $('pc-overlay'); if (!ov) return;
  ov.classList.add('is-dicht'); ov.classList.remove('sb-open'); document.body.classList.remove('sb-boek-open');
  _lijst = null;   // de DM kan intussen een eigen invocation toevoegen
  setTimeout(() => { if (!ov.classList.contains('sb-open')) { ov.style.display = 'none'; _ogen?.stop(); _ogen = null; } }, 420);
}
/** Er kwam een nieuwe stand binnen: teken bij, behalve midden in iets van jezelf. */
export function bijgewerkt() {
  const ov = $('pc-overlay'); if (!ov?.classList.contains('sb-open') || _bezig) return;
  if (!pact()) return sluit();
  if (_open()) _tekenLijst();
  else if (!ov.contains(document.activeElement?.closest?.('[data-keuze]')) && !ov.querySelector('.pc-artikel--wacht:not(.is-zegel), .pc-artikel--weg')) { const t = $('pc-lees').scrollTop; _teken(); $('pc-lees').scrollTop = t; }
}
