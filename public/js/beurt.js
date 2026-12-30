// Jouw beurt: in een gevecht alles op één scherm. Wat je kunt met je Action, je Bonus Action en je
// Reaction, met je wapens, spells, klassekrachten, features en drankjes door elkaar, en bovenaan
// hoe je ervoor staat en hoeveel beurten het nog duurt.
//
// Dit scherm vraagt zelf niets op. Het blad van de speler haalt alles al binnen en legt het klaar in
// `window._beurtBron`; klassekracht.js en rage.js houden hun eigen stand bij. Zo kan hier nooit iets
// anders staan dan op je blad. Wat je kiest gaat wél naar de server (`meld`): dat is wat je bovenin een
// vak terugziet, en na afloop in het gevechtsverslag. Een vak dat je zo gebruikte gaat vanzelf op slot;
// met de hand omzetten kan altijd, want de app ziet niet wat er aan tafel gebeurt.
import { VAKKEN, ALTIJD, beurtStand, spellsPerVak, vakVanVoorwerp, klap, dezeBeurt, samen, wapenWorpen, tijdVanSpell } from './beurt-regels.js?v=4';
import { portret } from './combat-canvas.js?v=59';
import { actiesUitTekst, ACTIE_SOORTEN } from './geeft.js?v=62';
import { COND_INFO, COND_LABEL, COND_ICON } from './conditions.js?v=8';
import { api } from './api.js?v=334';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, o) => window.icon?.(n, o) || '';
const $ = (s) => document.querySelector(`#bt-overlay ${s}`);
const mijnId = () => window.app?.state?.characterId || null;

let _open = false, _vak = 'actie', _uitleg = '', _paneel = '', _feat = { sleutel: '', features: [], aanvallen: 1 }, _acties = [], _gevecht = null, _veegAf = null, _pop = null, _druk = null;

// Een knop zegt wat hij doet (Afstrepen), de stand staat naast de naam (gebruikt). Anders leest de knop als de stand.
// ── Wat je deze ronde al gebruikte ──────────────────────────────────────────
// Het hangt aan de hoeveelste beurt van jou het is. Begint er een nieuwe, dan klopt het nummer niet
// meer en heb je alles terug, ook je Reaction. Er hoeft dus nergens iets gewist te worden.
const OPSLAG = () => `beurt:${mijnId()}`;
function gebruikt(nr) {
  try { const s = JSON.parse(localStorage.getItem(OPSLAG()) || 'null'); return s?.nr === nr && s.start === startVan() ? s.vak || {} : {}; } catch { return {}; }
}
const startVan = () => bron()?.gevecht?.regie?.start || bron()?.gevecht?.startedAt || (bron()?.gevecht?.combatants || []).map(c => c.id).sort()[0] || '';
const beurt = () => { const { nr } = stand(); return dezeBeurt(bron()?.gevecht?.daden, nr, gebruikt(nr), _feat.aanvallen); };
function wissel(vak) {
  const { nr } = stand(), nu = { ...gebruikt(nr), [vak]: !beurt().op[vak] };
  try { localStorage.setItem(OPSLAG(), JSON.stringify({ nr, start: startVan(), vak: nu })); } catch { /* dan alleen tot je ververst */ }
  _teken();
}

const bron = () => (window._beurtBron?.charId === mijnId() ? { ...window._beurtBron, gevecht: _gevecht || window._beurtBron.gevecht } : null);
const stand = () => beurtStand(bron()?.gevecht, mijnId());

// ── Wat je kiest gaat mee in het verslag ────────────────────────────────────
/** Meldt een keuze. Buiten een gevecht gebeurt er niets, dus elk scherm mag dit roepen. */
async function meld(d) {
  const st = stand(); if (!st.doetMee) return;
  try { await api.post('/combat/daad', d); } catch (e) { window._showToast?.(e.message || 'Je keuze is niet bewaard'); }
}
// Sla je buiten je eigen beurt, dan is dat je Reaction (een Opportunity Attack).
const slagVak = () => (stand().aanZet ? 'actie' : 'reactie');
/** Gooit met een wapen en meldt het. Ook het spelersblad gebruikt deze. */
function gooi(w, deel) {
  const { raak, damage } = wapenWorpen(w), r = window.dice?.rollFlash?.(deel === 'raak' ? `1d20${raak}` : damage, w.name);
  if (r) meld({ soort: 'attack', naam: w.name, vak: slagVak(), deel, worp: r.total, type: deel === 'damage' ? r.label : '', nat: r.crit ? 20 : r.fumble ? 1 : null });
}
/** Een spell gaat pas mee als er in het boek echt een slot voor gebruikt is (of bij een cantrip op je plusje). */
const gecast = (s, level) => { const vak = tijdVanSpell(s?.casting_time); if (s?.name && vak) meld({ soort: 'spell', naam: s.name, vak, level }); };
async function haalWeg(id) { try { await api.post(`/combat/daad/${id}/weg`, {}); } catch (e) { window._showToast?.(e.message); } }

// ── Wat er in elk vak ligt ──────────────────────────────────────────────────
/** Een regel: `doe` is wat er gebeurt als je hem aantikt. */
function regel({ icoon, beeld = '', prent = '', naam, sub = '', rechts = '', doe = null, uit = false, waarom = '', knoppen = '', klas = '' }) {
  const i = doe ? _acties.push(doe) - 1 : -1;
  const kop = `<span class="bt-icoon${prent ? ' bt-icoon--prent' : ''}">${prent || ic(icoon)}${beeld ? `<img src="${esc(api.thumbUrl(beeld))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="bt-tekst"><b>${esc(naam)}</b>${sub || waarom ? `<small>${esc(uit && waarom ? waarom : sub)}</small>` : ''}</span>${rechts ? `<span class="bt-rechts">${rechts}</span>` : ''}`;
  return `<li class="bt-regel${uit ? ' is-op' : ''} ${klas}">${doe ? `<button type="button" class="bt-doe" data-doe="${i}">${kop}</button>` : `<div class="bt-doe">${kop}</div>`}${knoppen}</li>`;
}
const groep = (naam, regels) => (regels.length ? `<h4 class="bt-kop">${esc(naam)}</h4><ul class="bt-lijst">${regels.join('')}</ul>` : '');
const knop = (label, titel, doe) => `<button type="button" class="bt-worp" data-doe="${_acties.push(doe) - 1}" title="${esc(titel)}">${esc(label)}</button>`;
const vink = (d) => `<button type="button" class="bt-vink" data-doe="${_acties.push(() => meld(d)) - 1}" title="Dit doe ik" aria-label="${esc(d.naam)}: dit doe ik">${ic('plus')}</button>`;
// Het wapen zelf, uit dezelfde tekeningen als de werkbank en de medaillekast. Kennen die het niet, dan een zwaard.
function prentVan(naam) {
  if (!_druk) return '';
  const v = _druk.vormVan(naam); return _druk.WAPENS.includes(v) ? _druk.blauwdrukSvg(naam, { kaal: true, af: true }) : '';
}
const kaal = (s) => String(s || '').toLowerCase().replace(/^channel divinity:\s*/, '').replace(/[^a-z]+/g, ' ').trim();
// Features die al als kracht in de lijst staan, maar daar anders heten.
const DUBBEL = new Set(['rage', 'bardic inspiration', 'channel divinity', 'wild shape', 'monk s focus', 'lay on hands', 'paladin s smite', 'favored enemy', 'font of magic', 'eldritch invocations', 'spellcasting', 'pact magic', 'fighting style', 'combat superiority', 'psionic power', 'breath of the dragon']);

function wapens(b) {
  const meester = window._krachtStand?.()?.medailles?.wapens || [];
  const g = (window._krachtStand?.()?.klassen || []).flatMap(k => k.actief).find(a => a.gedaante)?.gedaante;
  // Ben je een beest, dan sla je met zijn klauwen en niet met je zwaard.
  if (g) return [regel({ icoon: 'paw-print', naam: g.naam, sub: g.aanvallen.join(' · ') || 'Zijn aanvallen staan in het veldboek', doe: () => window._krachtOpen?.('boek', g.naam) })];
  return b.wapens.filter(w => w?.name).map(w => {
    const m = meester.find(x => kaal(w.name).includes(kaal(x.naam)))?.mastery, worp = wapenWorpen(w);
    const k = (worp.raak ? knop(worp.raak, 'Attack roll', () => gooi(w, 'raak')) : worp.dc ? `<span class="bt-dc">${esc(worp.dc)}</span>` : '')
      + (worp.damage ? knop(worp.damage, 'Damage', () => gooi(w, 'damage')) : '') + vink({ soort: 'attack', naam: w.name, vak: slagVak() });
    const spell = b.spells.findIndex(s => kaal(s.name) === kaal(w.name));
    return regel({ icoon: spell >= 0 ? 'sparkles' : /unarmed|fist/i.test(w.name) ? 'hand-fist' : 'sword', prent: spell < 0 ? prentVan(w.name) : '', beeld: spell < 0 ? '' : `spell-img-${b.spells[spell].index}`, klas: spell < 0 ? '' : 'bt-regel--spell', doe: spell < 0 ? null : () => window._openSpellbook?.(spell), naam: w.name, sub: [m && `Mastery: ${m}`, ...(w.props || [])].filter(Boolean).slice(0, 3).join(' · '), knoppen: `<span class="bt-worpen">${k}</span>` });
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
  return l.filter(s => vak !== 'actie' || s.level || !wapen.has(kaal(s.naam))).map(s => regel({ icoon: s.level ? 'wand-sparkles' : 'sparkles', beeld: s.index && `spell-img-${s.index}`, naam: s.naam, uit: !s.kan, knoppen: s.level ? '' : vink({ soort: 'spell', naam: s.naam, vak }), waarom: 'Geen spell slot over', klas: 'bt-regel--spell',
    sub: [s.level ? `Level ${s.level}` : 'Cantrip', s.bezig ? 'je houdt hem vast' : s.concentration && 'Concentration'].filter(Boolean).join(' · '), doe: () => window._openSpellbook?.(s.i) }));
}
function features(vak) {
  const al = new Set((window._krachtStand?.()?.klassen || []).flatMap(k => k.acties.map(a => kaal(a.label))));
  return _feat.features.filter(f => f.kost.includes(vak) && !al.has(kaal(f.naam)) && !DUBBEL.has(kaal(f.naam)))
    .map(f => regel({ icoon: ACTIE_SOORTEN.find(a => a.v === vak)?.icon || 'star', naam: f.naam, sub: f.wat.join(' of ') || f.van, knoppen: vink({ soort: 'feature', naam: f.naam, vak }), doe: () => window.app?.openModal?.(f.naam, f.van, f.html) }));
}
function voorwerpen(b, vak) {
  return b.items.filter(i => vakVanVoorwerp(i, actiesUitTekst) === vak)
    .map(i => regel({ icoon: /potion/i.test(i.data?.itemType || '') ? 'potion' : 'package', beeld: i.data?.imageId || i.imageId || i.id, naam: i.name, sub: i._maxCharges ? `${i._charges} van ${i._maxCharges} charges` : i._qty > 1 ? `Je hebt er ${i._qty}` : i.data?.itemType || '',
      doe: () => window._boedelOpen?.(i.id), knoppen: window._itemWorpPillen?.(i) || '' }));
}
const altijd = (vak) => (ALTIJD[vak].length ? `<h4 class="bt-kop">Kan altijd</h4><div class="bt-altijd">${ALTIJD[vak].map(([n, i]) => `<button type="button" class="bt-chip" data-uitleg="${esc(n)}" aria-expanded="${_uitleg === n}">${ic(i)} ${esc(n)}</button>`).join('')}</div>${ALTIJD[vak].some(([n]) => n === _uitleg) ? `<div class="bt-uitleg"><p>${esc(ALTIJD[vak].find(([n]) => n === _uitleg)[2])}</p>${vak === 'vrij' ? '' : `<button type="button" class="bt-op" data-doe="${_acties.push(() => { const naam = _uitleg; _uitleg = ''; meld({ soort: 'standaard', naam, vak }); }) - 1}">${ic('plus')} Dit doe ik</button>`}</div>` : ''}` : '');
/** Wat je in dit vak al deed. Wat je zelf aantikte kun je terugnemen; een charge of een use niet. */
const gedaan = (daden) => (daden.length ? `<ul class="bt-gedaan" aria-label="Deze beurt">${samen(daden).map(d => `<li>${esc(d.naam)}${d.n > 1 ? ` ×${d.n}` : ''}${['attack', 'spell', 'feature', 'standaard'].includes(d.soort) ? `<button type="button" data-doe="${_acties.push(() => haalWeg(d.laatste.id)) - 1}" aria-label="${esc(d.naam)} weghalen">${ic('x')}</button>` : ''}</li>`).join('')}</ul>` : '');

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
// De tekens rond je token: Heroic Inspiration, een Bardic die, een vloek. Dezelfde lijst als op het partyportret.
const TEKEN = { levelup: 'star', inspiratie: 'sparkles', bardic: 'music', vloek: 'skull', buff: 'beer', exhaustion: 'hourglass' };
const tekensVan = (b) => (window._badgesVan?.(b.charId) || []).filter(x => x.soort !== 'levelup');
const tekensHtml = (b) => tekensVan(b).map((x, i) => `<button type="button" class="bt-teken bt-teken--${x.soort}" style="--i:${i}" data-uitleg="b:${i}" aria-expanded="${_uitleg === `b:${i}`}" aria-label="${esc(x.label)}">${ic(TEKEN[x.soort] || 'sparkles')}${x.getal ? `<b>${x.getal}</b>` : ''}</button>`).join('');
function tekenUitleg(b) {
  const x = _uitleg.startsWith('b:') ? tekensVan(b)[+_uitleg.slice(2)] : null; if (!x) return '';
  const doe = x.soort === 'bardic' ? () => window._bardicGebruik?.(b.charId) : x.soort === 'inspiratie' ? () => window._badgeWeg?.(b.charId, 'inspiratie', '') : null;
  return `<div class="bt-uitleg"><p><b>${esc(x.soort === 'inspiratie' ? 'Heroic Inspiration' : x.label)}</b> ${esc(x.uitleg || '')}</p>${doe ? `<button type="button" class="bt-op" data-doe="${_acties.push(() => { _uitleg = ''; doe(); }) - 1}">${ic('check')} Gebruiken</button>` : ''}</div>`;
}
function kopHtml(b, st) {
  const p = b.profiel, ik = (b.gevecht?.combatants || []).find(c => c.entityId === b.charId), conc = b.spells.find(s => s.concentrationActive);
  const feit = (l, v, i) => (v ? `<span class="bt-feit">${ic(i)}<small>${l}</small><b>${esc(v)}</b></span>` : '');
  const cond = (ik?.conditions || []).filter(c => c !== 'concentration' || !conc);
  return `
    <div class="bt-wie"><h3>${esc(ik?.vorm?.naam ? `${b.naam} (${ik.vorm.naam})` : b.naam)}</h3><p class="bt-wanneer${st.aanZet ? ' is-nu' : ''}">${st.aanZet ? 'Jij bent aan zet' : st.nog === 1 ? 'Jij bent hierna' : `Nog ${st.nog} beurten`}<span>Ronde ${b.gevecht.round || 1}</span></p>
      <div class="bt-balk ${b.hpCls}"><span style="width:${b.hpPct}%"></span><b>${b.hp ?? '?'} / ${b.max ?? '?'}${b.temp ? ` <i>+${b.temp}</i>` : ''}</b></div>
      <div class="bt-hp"><button type="button" data-bt="af" aria-label="Damage" title="Damage">−</button>
        <input id="bt-aantal" type="number" inputmode="numeric" min="1" max="999" placeholder="1" aria-label="Hoeveel HP">
        <button type="button" data-bt="bij" aria-label="Healing" title="Healing">+</button></div></div>
    <div class="bt-feiten">${feit('AC', ik?.vorm?.ac || p.ac, 'shield')}${feit('Speed', p.speed, 'footprints')}${feit('Spell DC', p.spellSaveDC, 'target')}${slotsHtml(b.slots)}</div>
    ${conc || cond.length ? `<div class="bt-condities">${conc ? `<button type="button" class="bt-chip bt-chip--conc" data-doe="${_acties.push(() => window._openSpellbook?.(b.spells.indexOf(conc))) - 1}">${ic('brain')} ${esc(conc.name)}</button>` : ''}${cond.map(c => `<button type="button" class="bt-chip" style="--c:${COND_ICON[c]?.[1] || '#c4a87a'}" data-uitleg="c:${esc(c)}" aria-expanded="${_uitleg === `c:${c}`}">${ic(COND_ICON[c]?.[0] || 'zap')} ${esc(COND_LABEL[c])}</button>`).join('')}</div>` : ''}
    ${_uitleg.startsWith('c:') ? `<div class="bt-uitleg"><p>${esc(COND_INFO[_uitleg.slice(2)]?.desc || 'Vraag je DM wat dit doet.')}</p></div>` : tekenUitleg(b)}`;
}
function deurenHtml(b) {
  const d = window._krachtDeuren?.() || [];
  return `<div class="bt-deuren">${d.map(x => `<button type="button" class="bt-deur" data-thema="${esc(x.thema)}" data-doe="${_acties.push(() => window._krachtOpen?.(x.spel, '')) - 1}">${ic(x.icoon)} ${esc(x.naam)}</button>`).join('')}${b.spells.length ? `<button type="button" class="bt-deur bt-deur--boek" data-doe="${_acties.push(() => window._openSpellbook?.()) - 1}">${ic('open-book')} Spreukenboek</button>` : ''}</div>`;
}

function _bouw() {
  if (document.getElementById('bt-overlay')) return;
  const ov = document.createElement('div');
  ov.id = 'bt-overlay'; ov.className = 'bt-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Jouw beurt');
  ov.innerHTML = `<div class="bt-vel"><header class="bt-top"><div class="bt-token"><canvas></canvas><div class="bt-tekens"></div></div><div class="bt-kop-in"></div><div class="bt-hoek">${window._helpBtn?.('beurt') || ''}<button type="button" class="bt-dicht" data-bt="dicht" aria-label="Sluiten">${ic('x')}</button></div></header>
    <nav class="bt-tabs" role="tablist"></nav><div class="bt-midden"></div></div>`;
  ov.addEventListener('click', _klik);
  ov.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'bt-aantal') { e.preventDefault(); _hp(-1); } });
  document.body.append(ov);
}
function _teken() {
  const b = bron(), st = stand(); if (!_open || !b) return;
  if (!st.doetMee) { sluit(); return; }
  // Vult iemand net iets in, dan wachten we: een hertekening zou het wegvegen.
  if (_paneel) return;
  const vel = $('.bt-vel'), getypt = $('#bt-aantal')?.value || '', focus = document.activeElement?.id === 'bt-aantal', schuif = vel.scrollTop, { per, op } = beurt();
  _acties = [];
  const plaat = (b.gevecht.combatants || []).find(c => c.backdropId)?.backdropId, rgb = window._dobbel3d?.STIJLEN?.[String(b.profiel.klasse || '').toLowerCase()]?.rgb;
  $('.bt-top').style.setProperty('--plaat', plaat ? `url("${api.thumbUrlBreed(plaat)}")` : 'none');
  if (rgb) $('.bt-top').style.setProperty('--kleur', `rgb(${rgb.join(' ')})`);
  $('.bt-top').classList.toggle('is-nu', st.aanZet);
  _pop?.zet(b.gevecht, b.charId, st.aanZet);
  $('.bt-tekens').innerHTML = tekensHtml(b);
  $('.bt-kop-in').innerHTML = kopHtml(b, st) + deurenHtml(b);
  $('.bt-tabs').innerHTML = VAKKEN.map(v => `<button type="button" role="tab" class="bt-tab bt-tab--${v.id}${op[v.id] ? ' is-op' : ''}" data-vak="${v.id}" aria-selected="${_vak === v.id}"><i class="bt-zegel">${ic(v.icoon)}</i><span>${v.naam}</span></button>`).join('');
  $('.bt-midden').innerHTML = VAKKEN.map(v => `<section class="bt-vak${_vak === v.id ? ' is-open' : ''}${op[v.id] ? ' is-op' : ''}" data-in="${v.id}">
    <div class="bt-vak-kop"><h4><i class="bt-zegel bt-zegel--${v.id}">${ic(v.icoon)}</i><span>${v.naam}${op[v.id] ? '<em>gebruikt</em>' : ''}</span></h4>${v.id === 'vrij' ? '' : `<button type="button" class="bt-op" data-op="${v.id}" aria-label="${v.naam} ${op[v.id] ? 'terugzetten' : 'afstrepen'}">${op[v.id] ? 'Terugzetten' : 'Afstrepen'}</button>`}</div>
    ${gedaan(per[v.id])}${inhoud(b, v.id) || '<p class="bt-leeg">Hier heb je nu niets voor.</p>'}</section>`).join('');
  vel.scrollTop = schuif;
  const inp = $('#bt-aantal'); inp.value = getypt; if (focus) inp.focus({ preventScroll: true });
}
// Een ander vak begint bovenaan, maar de kop die je wegschoof komt niet terug.
function _naarVak(id) { _vak = id; _uitleg = ''; _paneel = ''; const v = $('.bt-vel'); v.scrollTop = Math.min(v.scrollTop, $('.bt-top').offsetHeight); _teken(); }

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
  if (d.vak) _naarVak(d.vak);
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
  if (!_druk) import('./blauwdruk.js?v=5').then(m => { _druk = m; m.zetVerf(); _teken(); }).catch(() => { /* dan blijven het zwaardjes */ });
  _pop = portret($('canvas'));
  _teken();
  const ov = document.getElementById('bt-overlay'); ov.classList.add('is-open'); document.body.classList.add('bt-open');
  document.addEventListener('keydown', _toets);
  const stap = (n) => { const i = VAKKEN.findIndex(v => v.id === _vak) + n; if (!VAKKEN[i]) return false; _naarVak(VAKKEN[i].id); };
  _veegAf = window._veegNavigatie?.($('.bt-midden'), { vorige: () => stap(-1), volgende: () => stap(1), toetsen: false });
  _haalFeatures(bron());
}
export function sluit() {
  if (!_open) return;
  _open = false; _paneel = ''; _pop?.stop(); _pop = null; _veegAf?.(); _veegAf = null;
  document.removeEventListener('keydown', _toets);
  document.getElementById('bt-overlay')?.classList.remove('is-open'); document.body.classList.remove('bt-open');
}
/** Er kwam iets nieuws binnen: van het blad, van een kracht, of uit het gevecht. */
function ververs() { if (!_open) return; const b = bron(); if (b) { _teken(); _haalFeatures(b); } }
function gevecht(g) {
  if (window._beurtBron && g) window._beurtBron.gevecht = g;
  const was = _open && stand().aanZet; _gevecht = g; if (!_open) return;
  // Je beurt begint: je begint weer bij je Action.
  if (!was && stand().aanZet) { _vak = 'actie'; _paneel = ''; }
  _teken();
}
/** De wapens op het spelersblad: dezelfde regels en dezelfde worpen als hier. Bewerken doet het blad zelf. */
export function wapenLijst(wapens) {
  return `<ul class="wp-lijst">${wapens.map((w, i) => ({ w, i, x: wapenWorpen(w) })).filter(({ w }) => w?.name).map(({ w, i, x }) => `<li><span class="wp-naam"><b>${esc(w.name)}</b>${w.props?.length ? `<small>${esc(w.props.join(' · '))}</small>` : ''}</span><span class="wp-worpen">${x.raak ? `<button type="button" class="wp-worp" title="Attack roll" onclick="window._beurt.wapen(${i},'raak')">${esc(x.raak)}</button>` : x.dc ? `<b>${esc(x.dc)}</b>` : ''}${x.damage ? `<button type="button" class="wp-worp" title="Damage" onclick="window._beurt.wapen(${i},'damage')">${esc(x.damage)}</button>` : ''}</span></li>`).join('')}</ul>`;
}
const wapen = (i, deel) => { const w = window._bladWapens?.[i]; if (w) gooi(w, deel); };
window._beurt = { open, sluit, ververs, gevecht, gecast, wapen, wapenLijst, isOpen: () => _open };
