// Jouw beurt: in een gevecht alles op één scherm. Wat je kunt met je Action, je Bonus Action en je
// Reaction, met je wapens, spells, klassekrachten, features en drankjes door elkaar, en bovenaan
// hoe je ervoor staat en hoeveel beurten het nog duurt.
//
// Dit scherm vraagt zelf niets op. Het blad van de speler haalt alles al binnen en legt het klaar in
// `window._beurtBron`; klassekracht.js en rage.js houden hun eigen stand bij. Zo kan hier nooit iets
// anders staan dan op je blad. Wat je al gebruikt hebt vink je zelf af: de app telt dat niet voor je,
// want hij ziet niet wat er aan tafel gebeurt. Het blijft op je eigen telefoon.
import { VAKKEN, ALTIJD, beurtStand, spellsPerVak, vakVanVoorwerp, klap } from './beurt-regels.js?v=1';
import { actiesUitTekst, ACTIE_SOORTEN } from './geeft.js?v=61';
import { COND_INFO, COND_LABEL, COND_ICON } from './conditions.js?v=8';
import { api } from './api.js?v=334';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (s) => document.querySelector(`#bt-overlay ${s}`);
const mijnId = () => window.app?.state?.characterId || null;

let _open = false, _vak = 'actie', _uitleg = '', _paneel = '', _feat = { sleutel: '', features: [], aanvallen: 1 }, _acties = [], _gevecht = null, _veegAf = null;

// ── Wat je deze ronde al gebruikte ──────────────────────────────────────────
// Het hangt aan de hoeveelste beurt van jou het is. Begint er een nieuwe, dan klopt het nummer niet
// meer en heb je alles terug, ook je Reaction. Er hoeft dus nergens iets gewist te worden.
const OPSLAG = () => `beurt:${mijnId()}`;
function gebruikt(nr) {
  try { const s = JSON.parse(localStorage.getItem(OPSLAG()) || 'null'); return s?.nr === nr && s.start === startVan() ? s.vak || {} : {}; } catch { return {}; }
}
const startVan = () => bron()?.gevecht?.regie?.start || bron()?.gevecht?.startedAt || (bron()?.gevecht?.combatants || []).map(c => c.id).sort()[0] || '';
function wissel(vak) {
  const { nr } = stand(), nu = { ...gebruikt(nr) };
  nu[vak] = !nu[vak];
  try { localStorage.setItem(OPSLAG(), JSON.stringify({ nr, start: startVan(), vak: nu })); } catch { /* dan alleen tot je ververst */ }
  _teken();
}

const bron = () => (window._beurtBron?.charId === mijnId() ? { ...window._beurtBron, gevecht: _gevecht || window._beurtBron.gevecht } : null);
const stand = () => beurtStand(bron()?.gevecht, mijnId());

// ── Wat er in elk vak ligt ──────────────────────────────────────────────────
/** Een regel: `doe` is wat er gebeurt als je hem aantikt. */
function regel({ icoon, naam, sub = '', rechts = '', doe = null, uit = false, waarom = '', knoppen = '', klas = '' }) {
  const i = doe ? _acties.push(doe) - 1 : -1;
  const kop = `<span class="bt-icoon">${ic(icoon)}</span><span class="bt-tekst"><b>${esc(naam)}</b>${sub || waarom ? `<small>${esc(uit && waarom ? waarom : sub)}</small>` : ''}</span>${rechts ? `<span class="bt-rechts">${rechts}</span>` : ''}`;
  return `<li class="bt-regel${uit ? ' is-op' : ''} ${klas}">${doe ? `<button type="button" class="bt-doe" data-doe="${i}">${kop}</button>` : `<div class="bt-doe">${kop}</div>`}${knoppen}</li>`;
}
const groep = (naam, regels) => (regels.length ? `<h4 class="bt-kop">${esc(naam)}</h4><ul class="bt-lijst">${regels.join('')}</ul>` : '');
const knop = (label, titel, doe) => `<button type="button" class="bt-worp" data-doe="${_acties.push(doe) - 1}" title="${esc(titel)}">${esc(label)}</button>`;
const kaal = (s) => String(s || '').toLowerCase().replace(/^channel divinity:\s*/, '').replace(/[^a-z]+/g, ' ').trim();
// Features die al als kracht in de lijst staan, maar daar anders heten.
const DUBBEL = new Set(['rage', 'bardic inspiration', 'channel divinity', 'wild shape', 'monk s focus', 'lay on hands', 'paladin s smite', 'favored enemy', 'font of magic', 'eldritch invocations', 'spellcasting', 'pact magic', 'fighting style', 'combat superiority', 'psionic power', 'breath of the dragon']);

function wapens(b) {
  const meester = window._krachtStand?.()?.medailles?.wapens || [];
  const g = (window._krachtStand?.()?.klassen || []).flatMap(k => k.actief).find(a => a.gedaante)?.gedaante;
  // Ben je een beest, dan sla je met zijn klauwen en niet met je zwaard.
  if (g) return [regel({ icoon: 'paw-print', naam: g.naam, sub: g.aanvallen.join(' · ') || 'Zijn aanvallen staan in het veldboek', doe: () => window._krachtOpen?.('boek', g.naam) })];
  return b.wapens.filter(w => w?.name).map(w => {
    const m = meester.find(x => kaal(w.name).includes(kaal(x.naam)))?.mastery, bonus = String(w.atk || '').match(/^\s*([+-]?\s*\d+)\s*$/)?.[1]?.replace(/\s/g, '');
    const k = (bonus ? knop(/^[+-]/.test(bonus) ? bonus : `+${bonus}`, 'Attack roll', () => window.dice?.rollFlash(`1d20${/^[+-]/.test(bonus) ? bonus : `+${bonus}`}`, w.name)) : w.atk ? `<span class="bt-dc">${esc(w.atk)}</span>` : '')
      + (/\d*d\d/.test(w.dmg || '') ? knop(w.dmg, 'Damage', () => window.dice?.rollFlash(w.dmg, w.name)) : '');
    const spell = b.spells.findIndex(s => kaal(s.name) === kaal(w.name));
    return regel({ icoon: spell < 0 ? 'sword' : 'sparkles', klas: spell < 0 ? '' : 'bt-regel--spell', doe: spell < 0 ? null : () => window._openSpellbook?.(spell), naam: w.name, sub: [m && `Mastery: ${m}`, ...(w.props || [])].filter(Boolean).slice(0, 3).join(' · '), knoppen: k ? `<span class="bt-worpen">${k}</span>` : '' });
  });
}

function krachten(...tijden) {
  const s = window._krachtStand?.(), uit = [];
  for (const k of s?.klassen || []) for (const a of k.acties) {
    if (!tijden.includes(a.tijd || 'vrij')) continue;
    const b = a.bron && k.bronnen.find(x => x.key === a.bron);
    uit.push(regel({ icoon: a.icoon, naam: a.label, sub: a.regel || a.formule || '', uit: !a.beschikbaar, waarom: a.waarom, klas: 'bt-regel--kracht',
      rechts: b ? `${b.over}<i>/${b.max}</i>` : '', doe: a.beschikbaar || a.contract || a.oer ? (li) => _inzet(`${k.id}.${a.id}`, k.thema, li) : null }));
  }
  return uit;
}
function rage() {
  const r = window._rageStand?.(); if (!r) return [];
  if (r.actief) return [regel({ icoon: 'angry', naam: 'Je raast', sub: `+${r.schade} damage met Strength, en Resistance tegen gewone wapens`, klas: 'bt-regel--kracht' })];
  return [regel({ icoon: 'angry', naam: 'Rage', sub: `+${r.schade} damage met Strength`, rechts: `${r.over}<i>/${r.max}</i>`, uit: r.over <= 0, waarom: 'Geen Rage meer over', klas: 'bt-regel--kracht', doe: r.over > 0 ? () => window._krachtOpen?.('rots', '') : null })];
}
function spells(b, vak) {
  const l = spellsPerVak(b.spells, b.slots)[vak] || [];
  // Een cantrip die bij je wapens staat krijgt daar zijn worpen; hier zou hij er nog eens staan.
  const wapen = new Set(b.wapens.map(w => kaal(w?.name)));
  return l.filter(s => vak !== 'actie' || s.level || !wapen.has(kaal(s.naam))).map(s => regel({ icoon: s.level ? 'wand-sparkles' : 'sparkles', naam: s.naam, uit: !s.kan, waarom: 'Geen spell slot over', klas: 'bt-regel--spell',
    sub: [s.level ? `Level ${s.level}` : 'Cantrip', s.bezig ? 'je houdt hem vast' : s.concentration && 'Concentration'].filter(Boolean).join(' · '), doe: () => window._openSpellbook?.(s.i) }));
}
function features(vak) {
  const al = new Set((window._krachtStand?.()?.klassen || []).flatMap(k => k.acties.map(a => kaal(a.label))));
  return _feat.features.filter(f => f.kost.includes(vak) && !al.has(kaal(f.naam)) && !DUBBEL.has(kaal(f.naam)))
    .map(f => regel({ icoon: ACTIE_SOORTEN.find(a => a.v === vak)?.icon || 'star', naam: f.naam, sub: f.wat.join(' of ') || f.van, doe: () => window.app?.openModal?.(f.naam, f.van, f.html) }));
}
function voorwerpen(b, vak) {
  return b.items.filter(i => vakVanVoorwerp(i, actiesUitTekst) === vak)
    .map(i => regel({ icoon: /potion/i.test(i.data?.itemType || '') ? 'potion' : 'package', naam: i.name, sub: i._maxCharges ? `${i._charges} van ${i._maxCharges} charges` : i._qty > 1 ? `Je hebt er ${i._qty}` : i.data?.itemType || '',
      doe: () => window._boedelOpen?.(i.id), knoppen: window._itemWorpPillen?.(i) || '' }));
}
const altijd = (vak) => (ALTIJD[vak].length ? `<h4 class="bt-kop">Kan altijd</h4><div class="bt-altijd">${ALTIJD[vak].map(([n, i]) => `<button type="button" class="bt-chip" data-uitleg="${esc(n)}" aria-expanded="${_uitleg === n}">${ic(i)} ${esc(n)}</button>`).join('')}</div>${ALTIJD[vak].some(([n]) => n === _uitleg) ? `<p class="bt-uitleg">${esc(ALTIJD[vak].find(([n]) => n === _uitleg)[2])}</p>` : ''}` : '');

function inhoud(b, vak) {
  const n = _feat.aanvallen;
  const delen = {
    actie:   () => groep(n > 1 ? `Attack, ${n} keer` : 'Attack', wapens(b)) + groep('Bij je aanval', krachten('aanval')) + groep('Krachten', krachten('actie')),
    bonus:   () => groep('Krachten', [...rage(), ...krachten('bonus')]),
    reactie: () => groep('Krachten', krachten('reactie')),
    vrij:    () => groep('Krachten', krachten('vrij')),
  }[vak]();
  return delen + (vak === 'vrij' ? '' : groep('Spells', spells(b, vak)) + groep('Features', features(vak)) + groep('Voorwerpen', voorwerpen(b, vak))) + altijd(vak);
}

// ── Het scherm ──────────────────────────────────────────────────────────────
function slotsHtml(slots) {
  const r = Object.entries(slots || {}).filter(([, s]) => s?.max > 0);
  return r.length ? `<div class="bt-slots" aria-label="Spell slots">${r.map(([l, s]) => `<span title="Level ${l}: ${s.max - s.used} van ${s.max} over"><b>${l}</b>${Array.from({ length: s.max }, (_, i) => `<i class="${i < s.max - s.used ? 'is-vrij' : ''}"></i>`).join('')}</span>`).join('')}</div>` : '';
}
function kopHtml(b, st) {
  const p = b.profiel, ik = (b.gevecht?.combatants || []).find(c => c.entityId === b.charId), conc = b.spells.find(s => s.concentrationActive);
  const feit = (l, v) => (v ? `<span class="bt-feit"><small>${l}</small><b>${esc(v)}</b></span>` : '');
  return `
    <div class="bt-ik">
      <img class="bt-portret ${b.hpCls}" src="${api.thumbUrl(b.charId)}" alt="" onerror="this.remove()">
      <div class="bt-wie"><h3>${esc(b.naam)}</h3><p class="bt-wanneer${st.aanZet ? ' is-nu' : ''}">${st.aanZet ? 'Jij bent aan zet' : st.nog === 1 ? 'Jij bent hierna' : `Nog ${st.nog} beurten`}<span>Ronde ${b.gevecht.round || 1}</span></p></div>
      ${window._helpBtn?.('beurt') || ''}
      <button type="button" class="bt-dicht" data-bt="dicht" aria-label="Sluiten">${ic('x')}</button>
    </div>
    <div class="bt-hp"><button type="button" data-bt="af" aria-label="Damage" title="Damage">−</button>
      <input id="bt-aantal" type="number" inputmode="numeric" min="1" max="999" placeholder="1" aria-label="Hoeveel HP">
      <button type="button" data-bt="bij" aria-label="Healing" title="Healing">+</button>
      <div class="bt-balk ${b.hpCls}"><span style="width:${b.hpPct}%"></span><b>${b.hp ?? '?'} / ${b.max ?? '?'}${b.temp ? ` <i>+${b.temp}</i>` : ''}</b></div></div>
    <div class="bt-feiten">${feit('AC', p.ac)}${feit('Speed', p.speed)}${feit('Spell DC', p.spellSaveDC)}${slotsHtml(b.slots)}</div>
    ${conc || ik?.conditions?.length ? `<div class="bt-condities">${conc ? `<button type="button" class="bt-chip bt-chip--conc" data-doe="${_acties.push(() => window._openSpellbook?.(b.spells.indexOf(conc))) - 1}">${ic('brain')} ${esc(conc.name)}</button>` : ''}${(ik?.conditions || []).filter(c => c !== 'concentration' || !conc).map(c => `<button type="button" class="bt-chip" data-uitleg="c:${esc(c)}" aria-expanded="${_uitleg === `c:${c}`}">${ic(COND_ICON[c]?.[0] || 'zap')} ${esc(COND_LABEL[c])}</button>`).join('')}</div>${_uitleg.startsWith('c:') ? `<p class="bt-uitleg">${esc(COND_INFO[_uitleg.slice(2)]?.desc || 'Vraag je DM wat dit doet.')}</p>` : ''}` : ''}`;
}
function deurenHtml(b) {
  const d = window._krachtDeuren?.() || [];
  return `<div class="bt-deuren">${d.map(x => `<button type="button" class="bt-deur" data-thema="${esc(x.thema)}" data-doe="${_acties.push(() => window._krachtOpen?.(x.spel, '')) - 1}">${ic(x.icoon)} ${esc(x.naam)}</button>`).join('')}${b.spells.length ? `<button type="button" class="bt-deur bt-deur--boek" data-doe="${_acties.push(() => window._openSpellbook?.()) - 1}">${ic('open-book')} Spreukenboek</button>` : ''}</div>`;
}

function _bouw() {
  if (document.getElementById('bt-overlay')) return;
  const ov = document.createElement('div');
  ov.id = 'bt-overlay'; ov.className = 'bt-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Jouw beurt');
  ov.innerHTML = `<div class="bt-vel"><header class="bt-top"></header><div class="bt-midden"></div></div>`;
  ov.addEventListener('click', _klik);
  ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'bt-aantal') { e.preventDefault(); _hp(-1); } });
  document.body.append(ov);
}
function _teken() {
  const b = bron(), st = stand(); if (!_open || !b) return;
  if (!st.doetMee) { sluit(); return; }
  // Vult iemand net iets in, dan wachten we: een hertekening zou het wegvegen.
  if (_paneel) return;
  const getypt = $('#bt-aantal')?.value || '', focus = document.activeElement?.id === 'bt-aantal', schuif = $('.bt-midden').scrollTop, op = gebruikt(st.nr);
  _acties = [];
  $('.bt-top').innerHTML = kopHtml(b, st) + deurenHtml(b)
    + `<nav class="bt-tabs" role="tablist">${VAKKEN.map(v => `<button type="button" role="tab" class="bt-tab${op[v.id] ? ' is-op' : ''}" data-vak="${v.id}" aria-selected="${_vak === v.id}">${ic(op[v.id] ? 'check' : v.icoon)}<span>${v.naam}</span></button>`).join('')}</nav>`;
  $('.bt-midden').innerHTML = VAKKEN.map(v => `<section class="bt-vak${_vak === v.id ? ' is-open' : ''}${op[v.id] ? ' is-op' : ''}" data-in="${v.id}">
    <div class="bt-vak-kop"><h4>${ic(v.icoon)} ${v.naam}</h4>${v.id === 'vrij' ? '' : `<button type="button" class="bt-op" data-op="${v.id}" aria-pressed="${!!op[v.id]}">${ic(op[v.id] ? 'refresh-cw' : 'check')} ${op[v.id] ? 'Toch nog over' : 'Gebruikt'}</button>`}</div>
    ${inhoud(b, v.id) || '<p class="bt-leeg">Hier heb je nu niets voor.</p>'}</section>`).join('');
  $('.bt-midden').scrollTop = schuif;
  const inp = $('#bt-aantal'); inp.value = getypt; if (focus) inp.focus();
}

async function _hp(richting) {
  const inp = $('#bt-aantal'), n = Math.min(999, Math.max(1, parseInt(inp.value) || 1)), b = bron(); inp.value = '';
  if (richting > 0) { window._dashHpChange?.(n); return; }
  const k = klap(n, b.temp);
  if (k.temp) await window._dashTempHpChange?.(-k.temp);
  if (k.hp) window._dashHpChange?.(-k.hp);
}
function _inzet(sleutel, thema, li) {
  $('.bt-inzet')?.remove();
  const plek = document.createElement('div'); plek.className = 'bt-inzet'; plek.dataset.thema = thema;
  if (!window._krachtInzet?.(sleutel, plek)) return;
  _paneel = sleutel; li.append(plek); plek.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function _klik(e) {
  const t = e.target;
  if (t.id === 'bt-overlay') { sluit(); return; }
  // Het paneel van een kracht regelt zichzelf (klassekracht.js); hier alleen dat het daarna weg mag.
  if (t.closest('[data-kk-doe], [data-kk-dicht]')) { _paneel = ''; return; }
  if (t.closest('.bt-inzet')) return;
  const b = t.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.bt === 'dicht') { sluit(); return; }
  if (d.bt) { _hp(d.bt === 'af' ? -1 : 1); return; }
  if (_paneel && !d.doe) { _paneel = ''; }
  if (d.vak) { _vak = d.vak; _uitleg = ''; $('.bt-midden').scrollTop = 0; _teken(); }
  else if (d.op) wissel(d.op);
  else if (d.uitleg) { _uitleg = _uitleg === d.uitleg ? '' : d.uitleg; _teken(); }
  else if (d.doe) { if (_paneel) _paneel = ''; _acties[+d.doe]?.(b.closest('li')); }
}
const _toets = (e) => { if (e.key === 'Escape' && _open && !document.querySelector('.sb-open, .modal-overlay.active')) { e.stopPropagation(); sluit(); } };

async function _haalFeatures(b) {
  const p = b.profiel, sleutel = JSON.stringify([p.klasse, p.subclass, p.level, p.multiclass, p.klasseLevel, p.multiKlasse, p.multiSubclass, p.multiKlasseLevel, p.origin, p.originVariant, p.featChoices]);
  if (sleutel === _feat.sleutel) return;
  try { _feat = { sleutel, ...(await window.progressie.beurtFeatures(p)) }; } catch (e) { console.error('Features voor het beurtscherm', e); return; }
  _teken();
}
export async function open() {
  if (_open || !mijnId()) return;
  _gevecht = null;
  if (!bron()) { try { await window._bladLaden?.(); } catch { /* hieronder */ } }
  const st = stand();
  if (!st.doetMee) { window._showToast?.('Je doet nu niet mee aan een gevecht.'); return; }
  _bouw(); _open = true; _paneel = _uitleg = ''; _vak = 'actie';
  _teken();
  const ov = document.getElementById('bt-overlay'); ov.classList.add('is-open'); document.body.classList.add('bt-open');
  document.addEventListener('keydown', _toets);
  const stap = (n) => { const i = VAKKEN.findIndex(v => v.id === _vak) + n; if (!VAKKEN[i]) return false; _vak = VAKKEN[i].id; _paneel = ''; $('.bt-midden').scrollTop = 0; _teken(); };
  _veegAf = window._veegNavigatie?.($('.bt-midden'), { vorige: () => stap(-1), volgende: () => stap(1), toetsen: false });
  _haalFeatures(bron());
}
export function sluit() {
  if (!_open) return;
  _open = false; _paneel = ''; _veegAf?.(); _veegAf = null;
  document.removeEventListener('keydown', _toets);
  document.getElementById('bt-overlay')?.classList.remove('is-open'); document.body.classList.remove('bt-open');
}
/** Er kwam iets nieuws binnen: van het blad, van een kracht, of uit het gevecht. */
function ververs() { if (!_open) return; const b = bron(); if (b) { _teken(); _haalFeatures(b); } }
function gevecht(g) {
  const was = _open && stand().aanZet; _gevecht = g; if (!_open) return;
  // Je beurt begint: je begint weer bij je Action.
  if (!was && stand().aanZet) { _vak = 'actie'; _paneel = ''; }
  _teken();
}
window._beurt = { open, sluit, ververs, gevecht, isOpen: () => _open };
