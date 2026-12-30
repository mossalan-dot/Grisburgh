// De buit. Eén kist en één soort kaart, op drie plekken: het tafelscherm, de telefoon van
// een speler en het venster van de DM. De kist gaat open, de kaarten komen er een voor een
// uit, en wie iets wil legt zijn portret erop. Willen er meer hetzelfde, dan zie je de worp.
//
// `kaart`, `wie`, `paneelHtml` en `dmHtml` geven een string terug en halen niets op. Een
// voorwerp zonder afbeelding krijgt de tekening van de werkbank (blauwdruk.js).

import { api } from './api.js?v=336';
import { maakKist, besteVan, KLEUR } from './kist.js?v=2';

const ic = (naam, o) => window.icon(naam, o);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const rust = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const hoor = (soort, wat) => window._hoor?.(soort, wat);

/** 'very-rare' uit "Very Rare" of "Zeer zeldzaam"; '' als er niets staat. */
export const zeldzaam = (r) => { const s = String(r || '').toLowerCase(); return !s ? '' : /legend|artifact|artefact/.test(s) ? 'legendary' : /very|zeer/.test(s) ? 'very-rare' : /uncommon|ongewoon/.test(s) ? 'uncommon' : /rare|zeldzaam/.test(s) ? 'rare' : 'common'; };
const RARITEIT = ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary'];

let _druk = null;
const metDruk = () => (_druk ? Promise.resolve() : import('./blauwdruk.js?v=5').then(m => { _druk = m; m.zetVerf(); }).catch(() => { /* dan het icoon */ }));
// blauwdruk.js kent de Engelse namen van magic items; een vondst heet hier vaak anders.
const WOORD = [['light crossbow', /kruisboog/], ['longsword', /zwaard|kling|sabel/], ['dagger', /dolk|\bmes\b/], ['battleaxe', /bijl/], ['warhammer', /hamer/], ['longbow', /boog\b/], ['spear', /speer|lans/], ['staff', /\bstaf\b/], ['wand', /toverstok/], ['shield', /schild/], ['ring', /ring\b/],
  ['cloak', /mantel|gewaad|kleed/], ['boots', /laarzen|schoenen/], ['gloves', /handschoen/], ['helm', /hoed|kroon|masker/], ['armor', /harnas|pantser|kuras/], ['belt', /riem|gordel/], ['book', /boek/], ['flask', /potion|elixir|elixer|drank|fles|\boil\b|\bolie\b/], ['tankard', /beker|kelk|kruik|\bkan\b/], ['amulet', /ketting|hanger|broche/], ['key', /sleutel/], ['gem', /steen|robijn|diamant|smaragd|saffier|juweel|parel/], ['bag', /\btas\b|\bzak\b|buidel|rugzak/], ['lantern', /lamp|lantaarn|kaars/], ['horn', /hoorn|fluit/], ['rope', /touw/], ['broom', /bezem/]];
/** Onder welke naam de werkbank dit tekent, of '' als hij er geen beeld bij heeft. */
export function tekenAls(naam, vormVan) {
  if (vormVan(naam) !== 'raderwerk') return naam;
  const w = WOORD.find(([, re]) => re.test(String(naam || '').toLowerCase())); return w ? `${w[0]} ${naam}` : '';
}
/** Zijn eigen afbeelding, anders een tekening bij zijn naam, anders een pakje. */
export function plaat(it, druk = _druk) {
  if (it.beeld) return `<img src="/api/thumb/${esc(it.beeld)}" alt="">`;
  const als = druk ? tekenAls(it.naam, druk.vormVan) : '';
  return als ? druk.blauwdrukSvg(als, { kaal: true, af: true, rang: druk.rang(it.rariteit) }) : ic(/scroll|\brol\b|perkament/i.test(it.naam) ? 'scroll-text' : 'package');
}

const gezicht = (p, bij = '', klas = '') => `<span class="bu-gezicht ${klas}" title="${esc(p.naam)}"><i>${esc((p.naam || '?')[0])}</i><img src="/api/thumb/${esc(p.thumb)}" alt="" onerror="this.remove()">${bij}</span>`;
const voor = (p) => String(p.naam || '').split(' ')[0];

/** Gooide nog iemand evenveel als de winnaar? */
const gelijk = (it) => !!it.worpen && Object.values(it.worpen).filter(n => n === it.worpen[it.winnaar.id]).length > 1;
/** Wie dit wil, of wie het kreeg. `ik` is het personage dat kijkt. */
export function wie(it, ik = '') {
  const c = it.claimers || [], w = it.winnaar;
  if (w && w.id) return `<span class="bu-gezichten">${(it.worpen ? c : [w]).map(p => gezicht(p, it.worpen ? `<b class="bu-worp" data-worp="${+it.worpen[p.id] || 0}">${+it.worpen[p.id] || 0}</b>` : '', p.id === w.id ? 'is-winnaar' : 'is-verliezer')).join('')}</span><em class="bu-wint">${gelijk(it) ? 'Gelijk! Het lot kiest ' : 'Voor '}${w.id === ik ? 'jou!' : esc(voor(w))}</em>`;
  if (it.status === 'overgeslagen') return '<em class="is-stil">Blijft liggen</em>';
  if (!c.length) return '<em class="is-stil">Nog niemand</em>';
  return `<span class="bu-gezichten">${c.map(p => gezicht(p)).join('')}</span><em>${c.length > 1 ? `${c.length} willen dit` : c[0].id === ik ? 'Jij wilt dit' : `${esc(voor(c[0]))} wil dit`}</em>`;
}

const knop = (it) => `<button type="button" class="bu-knop${it.ikClaim ? ' is-aan' : ''}" aria-pressed="${!!it.ikClaim}" onclick="window._buit.claim('${arg(it.id)}')">${it.ikClaim ? 'Toch niet' : 'Dit wil ik'}</button>`;
/** Eén kaart uit de kist. Met `bron` staat erbij uit welke vondst hij komt. */
export function kaart(it, i, { ik = '', bron = false, kiezen = false } = {}) {
  const naam = kiezen && it.entityId ? `<button type="button" class="bu-naam bu-naam--link" onclick="window._openDetail('voorwerpen','${arg(it.entityId)}')">${esc(it.naam)} ${ic('arrow-up-right')}</button>` : `<b class="bu-naam">${esc(it.naam)}</b>`;
  return `<article class="bu-kaart" data-id="${esc(it.id)}" data-rarity="${zeldzaam(it.rariteit)}" style="--i:${i}"><div class="bu-draai"><div class="bu-rug">${ic('sparkles')}</div>
    <div class="bu-voor"><div class="bu-plaat">${plaat(it)}</div>${naam}${it.rariteit ? `<small>${esc(it.rariteit)}</small>` : ''}${bron && it.bron ? `<small class="bu-bron">${esc(it.bron)}</small>` : ''}
      ${it.beschrijving ? `<p>${esc(it.beschrijving)}</p>` : ''}<div class="bu-wie">${wie(it, ik)}</div>${kiezen && it.status === 'open' ? knop(it) : ''}</div></div></article>`;
}

/** Een bedrag met de muntnamen van de campagne. */
export function geld(g) {
  const n = window._muntNamen(); return ['fl', 'kn', 'cl'].filter(k => g?.[k] > 0).map(k => `${g[k]} ${esc(n[k])}`).join(' · ');
}
const geldRegel = (d) => { const g = geld(d.goud), r = window._relictRegel?.(d.relicten); return g ? `${ic('coins')} <span>${g}${r ? ` <i>waaronder ${esc(r)}</i>` : ''}</span>` : ''; };

// ── Het toneel: tafelscherm en telefoon ─────────────────────────────────────
let S = null;   // { el, d, tafel, open, ik, klok }
export const isOpen = () => !!S;
const zoek = (k) => S?.el.querySelector(k);

function toneel(d, tafel) {
  sluit(); const el = document.createElement('div');
  el.id = 'loot-cinematic'; el.className = `bu-ov ${tafel ? 'bu-ov--tafel' : 'bu-ov--speler'}`;
  const bronnen = [...new Set((d.items || []).map(i => i.bron).filter(Boolean))];
  el.innerHTML = `<header class="bu-kop"><b>${esc(bronnen.length === 1 ? bronnen[0] : d.naam || 'Er is buit')}</b><span class="bu-geld"></span>${tafel ? '' : `<button type="button" class="bu-dicht" aria-label="Sluiten" onclick="window._buit.sluit()">${ic('x')}</button>`}</header>
    <div class="bu-kistvak"><canvas aria-hidden="true"></canvas><button type="button" class="bu-kist" aria-label="Open de kist"><span></span></button></div>
    <div class="bu-kaarten"></div><footer class="bu-voet"></footer>`;
  document.body.appendChild(el);
  S = { el, d, tafel, open: false, bron: bronnen.length > 1, ik: tafel ? '' : window.app?.state?.characterId || '', klok: [] };
  // Een mimic doet zich voor als een gewone kist: pas na de tik zie je verschil.
  S.kist = maakKist(zoek('canvas'), { kleur: KLEUR[besteVan((d.items || []).map(i => zeldzaam(i.rariteit)))], munten: !!d.mimic || !!geld(d.goud), mimic: !!d.mimic, stil: rust() });
  zoek('.bu-kist').addEventListener('click', () => { if (tafel && !d.mimic) api.post('/combat/loot/open', {}).catch(() => {}); draai(); });
}
const later = (ms, doe) => { const s = S; s?.klok.push(setTimeout(() => { if (S === s) doe(); }, ms)); };
const hint = (t) => { const h = zoek('.bu-kist span'); if (h) h.innerHTML = t; };

/** De kist gaat open, en dan komen de kaarten. */
function draai() {
  if (!S || S.draait || S.open) return;
  const s = S; s.draait = true; s.el.classList.add('is-draait');
  if (s.tafel || !window.soundManager?.heeftTafel?.()) window.soundManager?.mits?.('lootReveal', s.d.mimic ? 'kistslot' : 'kist');
  if (s.d.mimic) for (const ms of [2450, 2800]) later(ms, () => hoor('hap'));
  s.kist.open(() => { if (S === s) s.d.mimic ? mimic() : deel(); });
}
async function deel(meteen = false) {
  const s = S; await metDruk(); if (S !== s) return;
  S.open = true; S.el.classList.add('is-draait', 'is-open'); if (meteen || rust()) S.el.classList.add('is-meteen'); if (meteen) S.kist.staat();
  const items = (S.d.items || []).filter(i => i.naam);
  zoek('.bu-geld').innerHTML = geldRegel(S.d);
  zoek('.bu-kaarten').className = `bu-kaarten${items.length > 4 ? ' is-veel' : ''}${items.length > 8 ? ' is-heelveel' : ''}`;
  zoek('.bu-kaarten').innerHTML = items.map((it, i) => kaart(it, i, { ik: S.ik, bron: S.bron, kiezen: !S.tafel })).join('') || '<p class="bu-leeg">Alleen munten, maar die tellen ook.</p>';
  if (!S.tafel) later(1300, () => S.kist.stop());            // op een telefoon ligt hij toch achter de kaarten
  if (!meteen && geld(S.d.goud)) hoor('munt');
  if (!meteen) items.forEach((it, i) => later(500 + i * 260, () => (/^(very|leg)/.test(zeldzaam(it.rariteit)) ? hoor('licht') : hoor('kaartje'))));
  onder();
}
function mimic() {
  S.open = true; S.el.classList.add('is-open', 'is-mimic'); hoor('brul'); window._overgang?.tril('een');
  zoek('.bu-kop b').textContent = 'Het is geen kist.';
  zoek('.bu-voet').innerHTML = `<p>${esc(S.d.naam || 'De kist')} heeft tanden${S.d.encounterNaam ? `. <b>${esc(S.d.encounterNaam)}</b>` : ''}</p>`;
}
/** Onder de kaarten: wat er gaat gebeuren, of wat jij eraan overhoudt. */
function onder() {
  const v = zoek('.bu-voet'), d = S.d; if (!v || S.tafel) return;
  const deelt = d.gedeeldeBeurs ? 'Het geld gaat naar de gedeelde beurs.' : geld(d.goud) ? 'Het geld wordt eerlijk verdeeld.' : '';
  if (!d.verdeeld) { v.innerHTML = `<p>${(d.items || []).length ? 'Kies wat je wilt hebben. Willen er meer hetzelfde, dan beslist een d20.' : ''} ${deelt}</p>`; return; }
  const mijn = (d.items || []).filter(i => i.winnaar?.id === S.ik).map(i => esc(i.naam)), g = geld(d.aandeel), krijg = [...mijn, ...(g ? [g] : [])];
  v.innerHTML = `<p>${krijg.length ? `Je krijgt <b>${krijg.join('</b>, <b>')}</b>.` : 'Dit keer is er niets voor jou bij.'} ${d.gedeeldeBeurs ? deelt : ''}</p><button type="button" class="bu-knop" onclick="window._buit.naarBoedel()">Naar je Boedel</button>`;
}
/** Nieuwe stand: alleen de portretten en de knop veranderen, de kaarten blijven liggen. */
function zet(d) {
  const eerst = new Map((S.d.items || []).map(i => [i.id, i])); S.d = d; if (!S.open) return;
  let gooit = false;
  for (const it of d.items || []) {
    const el = [...S.el.querySelectorAll('.bu-kaart')].find(k => k.dataset.id === it.id); if (!el) continue;
    const vers = it.winnaar?.id && !eerst.get(it.id)?.winnaar?.id, w = el.querySelector('.bu-wie'), html = wie(it, S.ik);
    if (w._html !== html) { w.innerHTML = html; w._html = html; }
    el.querySelector('.bu-voor > .bu-knop')?.remove();
    if (!S.tafel && it.status === 'open' && !d.verdeeld) el.querySelector('.bu-voor').insertAdjacentHTML('beforeend', knop(it));
    el.classList.toggle('is-mijn', !!it.winnaar && it.winnaar.id === S.ik); el.classList.toggle('is-weg', it.status === 'overgeslagen');
    if (vers && it.worpen && !rust()) { gooit = true; werp(w); }
  }
  if (gooit) hoor('ratel');
  if (d.verdeeld && (d.items || []).some(i => i.winnaar?.id === S.ik)) later(gooit ? 1500 : 0, () => hoor('leer'));
  later(gooit ? 1500 : 0, onder);
}
/** De getallen draaien even door voordat ze stilvallen; pas dan zie je wie er wint. */
function werp(w) {
  w.classList.add('is-gooit'); const bols = [...w.querySelectorAll('.bu-worp')], t = setInterval(() => bols.forEach(b => { b.textContent = 1 + Math.floor(Math.random() * 20); }), 70);
  setTimeout(() => { clearInterval(t); bols.forEach(b => { b.textContent = b.dataset.worp; }); w.classList.remove('is-gooit'); }, 1400);
}

export function sluit() { if (!S) return; S.klok.forEach(clearTimeout); S.kist?.stop(); const el = S.el; S = null; el.id = ''; el.classList.add('gaat-weg'); setTimeout(() => el.remove(), 260); }

/** Het tafelscherm krijgt elke stand van de server, ook na herladen. */
export function tafel(d = {}) {
  if (d.weg) return sluit();
  document.getElementById('gr-afloop')?.click();            // de aftiteling van het gevecht maakt plaats
  metDruk();
  if (!S || !S.tafel || d.mimic || S.d.mimic || (S.d.afgerond && !d.afgerond)) {   // een andere kist
    toneel(d, true); hint(`${ic('mouse-pointer-2')} Tik om te openen`); if (d.open) { deel(true); } } else zet({ ...d, verdeeld: d.afgerond });
  if (d.afgerond) later(18000, sluit);
}

// ── De speler ───────────────────────────────────────────────────────────────
const haal = () => api.getLoot().catch(() => null);
const doetMee = (d) => !!d && (d.deelnemers || []).includes(window.app?.state?.characterId);
export async function open() {
  const d = await haal(); if (!doetMee(d) || !(d.actief || d.verdeeld)) return;
  metDruk(); toneel(d, false);
  if (d.open) return deel(true);
  if (window.soundManager?.heeftTafel?.()) hint('Deze kist staat ook op tafel. Tik om hem hier te openen.'); else hint(`${ic('mouse-pointer-2')} Tik om te openen`);
}
/** De DM laat de buit zien. Ben je net iets aan het doen, dan is het een melding. */
export function aangeboden() {
  const bezig = document.activeElement?.matches?.('input, textarea, [contenteditable]') || document.querySelector('.modal-overlay.active, .bt-overlay.is-open, body.sb-boek-open');
  if (!bezig) return open();
  window._showToast?.(`${ic('coins')} Er is buit. Tik om te kijken.`, open, 9000);
}
export async function ververs() { if (!S || S.tafel) return; const d = await haal(); if (!S || S.tafel) return; if (d) zet(d); else sluit(); }
const claim = async (id) => { try { await api.lootClaim(id); hoor('kaartje'); } catch (e) { window._showToast?.(esc(e.message || 'Dat lukte niet.')); } await ververs(); window._renderPlayerLoot?.(); };
const naarBoedel = () => { sluit(); window.app?.switchSection?.('mijn-karakter'); setTimeout(() => window._setPlayerSubTab?.('knapzak'), 300); };

/** De regel in je Boedel zolang er iets te verdelen is. Kiezen doe je bij de kist. */
export function paneelHtml(d, ik) {
  if (!d?.actief || !ik || !(d.deelnemers || []).includes(ik)) return '';
  const n = (d.items || []).length, wat = [n ? `${n} voorwerp${n === 1 ? '' : 'en'}` : '', geld(d.goud)].filter(Boolean).join(' en ');
  return `<div class="bu-paneel">${ic('coins')}<span><b>Er is buit</b>${d.open && wat ? `<small>${wat}</small>` : ''}</span><button type="button" class="bu-knop" onclick="window._buit.open()">Naar de kist</button></div>`;
}

// ── Het venster van de DM ───────────────────────────────────────────────────
const zin = (t) => (t ? `${t[0].toUpperCase()}${t.slice(1)}.` : '');
const dmRij = (it, binnen) => `<div class="bv-rij" data-rarity="${zeldzaam(it.rariteit)}"><span class="bv-plaat">${plaat(it)}</span>${binnen}</div>`;
const naamBlok = (it, bron) => `<div class="bv-naam"><b>${esc(it.naam)}</b><small>${[it.rariteit, bron ? it.bron : ''].filter(Boolean).map(esc).join(' · ')}</small></div>`;
/** Drie standen: klaarzetten, kiezen, en de uitslag. `o` heeft de teksten die van geld weten. */
export function dmHtml(d, o) {
  const bron = new Set((d.items || []).map(i => i.bron).filter(Boolean)).size > 1, P = 'window.dmPanel', kop = `<div class="bv-mee">${(d.wie || []).map(p => gezicht(p)).join('')}<span>${esc(zin(o.deel))}</span></div>`;
  const items = (d.items || []);
  if (d.verdeeld) return `<div class="bv">${items.map(it => dmRij(it, `${naamBlok(it, bron)}<div class="bu-wie">${wie(it)}</div>${it.status === 'overgeslagen' ? `<div class="bv-geef"><span>Toch geven aan</span>${(d.wie || []).map(p => `<button type="button" title="${esc(p.naam)}" aria-label="Geef aan ${esc(p.naam)}" onclick="${P}.lootToewijzen('${arg(it.id)}','${arg(p.id)}')">${gezicht(p)}</button>`).join('')}</div>` : ''}`)).join('') || ''}
    ${geld(d.goud) ? `<p class="bv-geld">${ic('coins')} <b>${geld(d.goud)}</b> <span>${esc(d.gedeeldeBeurs ? 'zit in de gedeelde beurs' : 'is verdeeld')}</span></p>` : ''}
    <div class="bv-voet">${o.hulp || ''}<button type="button" class="dm-btn dm-btn-primary" onclick="window.app.closeModal()">Klaar</button></div></div>`;
  if (d.actief) return `<div class="bv"><p class="bv-stand">${d.open ? 'De kist is open. De spelers kiezen wat ze willen.' : 'De kist staat klaar. Hij gaat open zodra iemand erop tikt.'}</p>
    ${items.map(it => dmRij(it, `${naamBlok(it, bron)}<div class="bu-wie">${wie(it)}</div>`)).join('')}
    ${geld(d.goud) ? `<p class="bv-geld">${ic('coins')} <b>${geld(d.goud)}</b> <span>${esc(zin(o.deel))}</span></p>` : ''}
    <div class="bv-voet"><button type="button" class="dm-btn dm-btn-ghost" onclick="${P}.lootCancel()">Afbreken</button><button type="button" class="dm-btn dm-btn-primary" onclick="${P}.lootVerdeeld()">${ic('dice')} Verdelen</button></div></div>`;
  return `<div class="bv">${items.map(it => dmRij(it, `<div class="bv-velden"><input class="dm-input" value="${esc(it.naam)}" placeholder="Naam" aria-label="Naam" onblur="${P}.lootItemField('${arg(it.id)}','naam',this.value)">
      <input class="dm-input" value="${esc(it.beschrijving || '')}" placeholder="Beschrijving" aria-label="Beschrijving" onblur="${P}.lootItemField('${arg(it.id)}','beschrijving',this.value)"></div>
      <select class="dm-select" aria-label="Zeldzaamheid" onchange="${P}.lootItemField('${arg(it.id)}','rariteit',this.value)"><option value="">Geen</option>${RARITEIT.map(r => `<option${zeldzaam(it.rariteit) === zeldzaam(r) ? ' selected' : ''}>${r}</option>`).join('')}</select>
      <button type="button" class="dm-btn dm-btn-ghost dm-btn-icon" title="Weghalen" aria-label="Weghalen" onclick="${P}.lootItemRemove('${arg(it.id)}')">${ic('trash')}</button>${bron && it.bron ? `<small class="bv-uit">${esc(it.bron)}</small>` : ''}`)).join('')}
    <button type="button" class="dm-btn dm-btn-ghost bv-erbij" onclick="${P}.lootItemAdd()">${ic('plus')} Voorwerp erbij</button>
    <label class="bv-geldveld">${ic('coins')} Geld <input class="dm-input" value="${esc(o.bedrag)}" placeholder="Vul hier een bedrag in" onchange="${P}.lootGoudChange(this.value)"><span>${esc(geld(d.goud) ? o.uitleg : '')}</span></label>
    ${kop}<div class="bv-voet"><button type="button" class="dm-btn dm-btn-ghost" onclick="${P}.lootCancel()">Niet doorgaan</button><button type="button" class="dm-btn dm-btn-primary" onclick="${P}.lootReveal()">Laat de kist zien</button></div></div>`;
}

if (typeof window !== 'undefined') {
  window._buit = { open, sluit, claim, naarBoedel, aangeboden, ververs, isOpen, gaatOpen: () => { if (S && !S.tafel) { S.d.open = true; draai(); } }, tekenen: metDruk };
  window._lootCinematic = tafel; window._lootCinematicSluit = sluit;
}
