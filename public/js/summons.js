// ════════════════════════════════════════════════════════════════════════════
//  WAT JE HEBT OPGEROEPEN
// ════════════════════════════════════════════════════════════════════════════
// Een Familiar loopt met je mee door de stad, een Faithful Steed draag je door
// een reis heen, een Steel Defender staat naast je als er niet gevochten wordt.
// Een summon is dus geen gevechtsding maar een **toestand van je personage** —
// hij staat in `dmState.playerSummons` en niet in `combat.json`, dat bij het
// sluiten van een gevecht wordt leeggegooid. Loopt er wél een gevecht, dan
// belandt hij óók op de kaart, met het initiatief van zijn baasje.
//
// **Je roept hem zelf op.** Zoals je zelf in Rage gaat en zelf Wild Shape
// aanzet: het is jouw spreuk. De DM ziet hem meteen verschijnen in de rij
// medestanders en, in een gevecht, op het canvas.
//
// **De app kent zijn cijfers lang niet altijd.** Zeven van de 25 kunnen we
// compleet neerzetten — hun gedaantes zijn gewone SRD-wezens (een Owl, een
// Warhorse, een Skeleton). De andere achttien staan in een boek waaruit we
// niets mogen overnemen, en de twaalf *Spirits* hebben bovendien geen vást
// statblok: hun HP en AC hangen af van het slotniveau. Daar vraagt dit venster
// ze één keer en onthoudt de server ze, zodat de tweede keer weer één klik is.
import { api } from './api.js?v=336';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escA = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const ic = (n, o) => window.icon?.(n, o) || '';

let _stand = { summons: [], aanbod: [] };
let _bezig = false;

async function _laad(id) {
  try { _stand = await api.get(`/characters/${id}/summons`) || { summons: [], aanbod: [] }; }
  catch { _stand = { summons: [], aanbod: [] }; }
  _stand.summons = _stand.summons || [];
  _stand.aanbod  = _stand.aanbod  || [];
  return _stand;
}

// **Een lange rust haalt niets weg.** Welke summons een nacht overleven
// verschilt per spreuk — een Familiar blijft tot je hem wegstuurt, een Bestial
// Spirit een uur — en dat staat in teksten die we niet hebben. Stilletjes
// wissen zou dus bij de helft fout zijn. Dus wist de app niets, maar zégt ze
// het wel: de server zet `oud` als er een rust overheen ging. Wegsturen is één
// klik.
const _oud = (s) => !!s.oud;

// Wanneer hij verdwijnt staat op zijn kaartje in Naslag (de DM zet het daar
// één keer); hier staat alleen wat eruit kwam.
const _VERDWIJNT = { rust: 'tot je lange rust', gevecht: 'tot het gevecht uit is' };

function _teken(el) {
  if (!el) return;
  const heeftAanbod = _stand.aanbod.length > 0;
  if (!_stand.summons.length && !heeftAanbod) { el.innerHTML = ''; return; }
  // Is er niemand, dan is een heel blok met "je hebt niemand" te veel: één knop zegt genoeg.
  if (!_stand.summons.length) { el.innerHTML = `<button type="button" class="sv-leeg" onclick="window.summons.kies()">${ic('sparkles')} Iemand oproepen</button>`; return; }
  el.innerHTML = `
    <div class="player-dash-section summon-blok">
      <div class="player-dash-section-title player-dash-section-title--with-btn">${ic('sparkles')} Opgeroepen</div>
      <div class="summon-lijst">${_stand.summons.map(s => `
        <div class="summon-rij${_oud(s) ? ' summon-rij--oud' : ''}">
          <span class="summon-naam">${esc(s.naam)}</span>
          <span class="summon-cijfers">${s.maxHp ? `${ic('heart')} ${esc(String(s.hp ?? s.maxHp))}/${esc(String(s.maxHp))}` : ''}${
            s.ac ? ` · ${ic('shield')} ${esc(String(s.ac))}` : ''}</span>
          ${_oud(s) ? '<span class="summon-oud-hint" title="Hij stond er al voor je laatste lange rust">van voor je rust</span>' : ''}
          ${_VERDWIJNT[s.verdwijnt] ? `<span class="summon-duur" title="Ingesteld op zijn kaartje in Naslag">${esc(_VERDWIJNT[s.verdwijnt])}</span>` : ''}
          <button type="button" class="summon-weg" title="Wegsturen"
            onclick="window.summons.weg('${escA(s.id)}')">${ic('x')}</button>
        </div>`).join('')}</div>
      ${heeftAanbod ? `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm summon-roep"
        onclick="window.summons.kies()">${ic('plus')} Roep op</button>` : ''}
    </div>`;
}

export async function summonBlok() {
  const el = document.getElementById('summon-blok');
  if (!el) return;
  const id = window._lastCharId;
  if (!id) { el.innerHTML = ''; return; }
  await _laad(id);
  _teken(el);
}

// ── Het kiesvenster ─────────────────────────────────────────────────────────
// Twee stappen in één scherm: wie, en in welke gedaante. Kennen we zijn
// cijfers niet, dan staan HP en AC erbij — voorgevuld met wat je de vorige keer
// intikte, want dan is dit de tweede keer één klik.
// Het eerste getal uit een veld: een statblok schrijft zijn HP als
// "22 (3d8 + 9)", en in het vakje hoort 22 te staan. Staat er een formule
// ("5 plus five times your Artificer level"), dan komt er niets — dan is het
// juist de bedoeling dat de speler hem zelf uitrekent.
const _getalUit = (x) => {
  const t = String(x ?? '').trim();
  const m = /^\s*(\d+)/.exec(t);
  return m ? m[1] : null;
};

// **Het statblok erbij, als we het kennen.** Niet het hele blok — dat staat in
// het boek — maar de regels waarmee je kunt beslissen: wat voor wezen het is,
// hoe snel hij is, en wat er over zijn AC en HP bekend is.
// Kies je een ander wezen, dan zijn dit de cijfers van dát wezen.
const _sbVan = (def, vorm) => (def.vormen || []).find(v => v.naam === vorm)?.statblok || def.statblok || null;
function _statblokHtml(sb) {
  if (!sb) return '';
  const regels = [
    [sb.size, sb.type].filter(Boolean).join(' '),
    sb.speed ? `Speed ${sb.speed}` : '',
    sb.senses || '',
  ].filter(Boolean);
  const cijfers = [sb.ac ? `AC ${sb.ac}` : '', sb.hp ? `HP ${sb.hp}` : ''].filter(Boolean);
  if (!regels.length && !cijfers.length) return '';
  return `<div class="summon-statblok">
    ${cijfers.length ? `<p class="summon-sb-cijfers">${cijfers.map(esc).join(' · ')}</p>` : ''}
    ${regels.length ? `<p class="summon-sb-regels">${regels.map(esc).join(' · ')}</p>` : ''}
  </div>`;
}

// "Owl, via Pact of the Chain", en niet twee keer dezelfde naam.
const _wieLabel = (x) => (x.geeft && x.geeft !== x.naam ? `${x.naam}, via ${x.geeft}` : x.naam);

function _keuzeHtml(def) {
  const o = def.onthouden || {};
  const vormen = def.vormen || [];
  const bekend = def.bekend;
  // Dezelfde gedaante als de vorige keer, anders de eerste van de lijst.
  const vorm = (vormen.find(v => v.naam === o.vorm) || vormen[0])?.naam || '';
  const sb = _sbVan(def, vorm);
  return `
    ${_stand.aanbod.length > 1 ? '' : `<div class="summon-kies-kop"><strong>${esc(_wieLabel(def))}</strong></div>`}
    ${vormen.length ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="summon-vorm">${vormen[0].variant ? 'Gedaante' : 'Welk wezen'}</label>
        <select class="dm-input" id="summon-vorm" onchange="window.summons._vormGewisseld()">
          <!-- **Een variant is geen onbekend wezen.** Bij een Familiar ís de
               gedaante een wezen: kies Bat en zijn statblok is het hele
               verhaal, en kennen we hem niet dan zeggen we dat. Bij een spirit
               blijft het hetzelfde wezen — Air, Land en Water veranderen één
               regel in zíjn statblok. "Statblok onbekend" zou daar een
               onwaarheid zijn: zijn statblok staat er juist wél. -->
          ${vormen.map(v => `<option value="${esc(v.naam)}"${vorm === v.naam ? ' selected' : ''}
            data-bekend="${v.bekend ? '1' : ''}">${esc(v.naam)}${
              v.bekend || v.variant ? '' : ' — statblok onbekend'}</option>`).join('')}
        </select>
      </div>` : ''}
    <div class="dm-form-row">
      <label class="dm-form-label" for="summon-naam">Hoe noem je hem?</label>
      <input class="dm-input" id="summon-naam" maxlength="60" value="${esc(o.naam || '')}"
        placeholder="${esc(def.naam)}">
    </div>
    <div id="summon-sb">${_statblokHtml(sb)}</div>
    <!-- **HP en AC staan er altijd.** Ze verschenen alleen als de app zijn
         cijfers níét kende, en dat was precies verkeerd om: juist bij een
         wezen waarvan de getallen van je level of je slotniveau afhangen —
         de hele Spirit-reeks — wil je ze zien en bijstellen vóór je hem
         neerzet. Kennen we ze wel, dan staan ze voorgevuld en is het nog
         steeds één klik.
         (Geen backticks in commentaar hierbinnen: template literal.) -->
    <div class="summon-cijfervelden" id="summon-cijfers">
      ${bekend ? '' : `<p class="dm-hint">Zijn statblok staat in ${esc(def.boek || 'het boek')} en mag hier niet staan.
        Lees zijn HP en AC daar af — de app onthoudt ze, dus de volgende keer is dit één klik.</p>`}
      ${_slotNiveau ? `<p class="summon-slot">${ic('sparkles')} Gecast met een slot van
        <strong>level ${_slotNiveau}</strong>${def.formuleZin
          ? ` — <span class="summon-formule">${esc(def.formuleZin)}</span>` : ''}</p>` : ''}
      <div class="dm-form-row">
        <label class="dm-form-label" for="summon-hp">HP</label>
        <input class="dm-input" id="summon-hp" type="number" min="1"
          value="${esc(o.hp ?? _getalUit(sb?.hp) ?? '')}" placeholder="bv. 30">
      </div>
      <div class="dm-form-row">
        <label class="dm-form-label" for="summon-ac">AC</label>
        <input class="dm-input" id="summon-ac" maxlength="20"
          value="${esc(o.ac ?? sb?.ac ?? '')}" placeholder="bv. 13">
      </div>
    </div>`;
}

// **Met welk slot je net castte.** Dat weet alleen het moment van casten, en
// het is precies het getal dat een spirit nodig heeft: zijn AC is "11 + the
// spell's level" en zijn HP loopt per slotniveau op. De app rekent er nog niets
// mee — hij onthoudt het en zet het erbij, zodat wie de HP invult niet hoeft te
// zoeken in welk slot het ook alweer was.
let _slotNiveau = null;
let _open = '';              // wie er in het venster staat, ook als er maar één te kiezen is

function kies(metgezelId, slot = null) {
  const lijst = _stand.aanbod;
  if (!lijst.length) { window._showToast?.('Je kunt nog niets oproepen'); return; }
  _slotNiveau = (slot >= 1 && slot <= 9) ? slot : null;
  const def = lijst.find(x => x.id === metgezelId) || lijst[0];
  _open = def.id;
  window.app.openModal('Roep iemand op', '', `
    ${lijst.length > 1 ? `
      <div class="dm-form-row">
        <label class="dm-form-label" for="summon-wie">Wie</label>
        <select class="dm-input" id="summon-wie" onchange="window.summons._wissel(this.value)">
          ${lijst.map(x => `<option value="${esc(x.id)}"${x.id === def.id ? ' selected' : ''}>${esc(_wieLabel(x))}</option>`).join('')}
        </select>
      </div>` : ''}
    <div id="summon-keuze">${_keuzeHtml(def)}</div>
    <div class="dm-feature-row" style="justify-content:flex-end">
      <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Annuleren</button>
      <button class="dm-btn dm-btn-primary" onclick="window.summons._roep('${escA(def.id)}')">${ic('sparkles')} Roep op</button>
    </div>`);
}

// Een andere kiezen hertekent alleen het onderste stuk. Het hele venster
// opnieuw openen zou de keuzelijst zijn focus kosten, en dan moet je er na elke
// wissel opnieuw heen.
function _wissel(metgezelId) {
  const vak = document.getElementById('summon-keuze');
  const def = _stand.aanbod.find(x => x.id === metgezelId);
  if (vak && def) vak.innerHTML = _keuzeHtml(def);
}

// Een gedaante die we kennen vult zichzelf; een die we niet kennen vraagt om
// cijfers. Dat kan per gedaante verschillen (vier van de vijf Greater Steeds
// staan in de SRD), dus de velden verschijnen bij het wisselen.
function _vormGewisseld() {
  const sel = document.getElementById('summon-vorm');
  const vak = document.getElementById('summon-cijfers');
  if (!sel || !vak) return;
  // **Niet meer verbergen** — zie het commentaar bij `summon-cijfers`: juist
  // bij een wezen waarvan de getallen van je level afhangen wil je ze zien.
  // Wat wél per gedaante verschilt is de hint erboven: kennen we deze
  // gedaante, dan hoef je niets op te zoeken.
  vak.hidden = false;
  const hint = vak.querySelector('.dm-hint');
  if (hint) hint.hidden = sel.selectedOptions[0]?.dataset.bekend === '1';
  // Een variant is hetzelfde wezen; dan blijft staan wat er stond.
  const def = _stand.aanbod.find(x => x.id === (document.getElementById('summon-wie')?.value || _open));
  const v = (def?.vormen || []).find(x => x.naam === sel.value);
  if (!v || v.variant) return;
  const plek = document.getElementById('summon-sb'); if (plek) plek.innerHTML = _statblokHtml(v.statblok);
  document.getElementById('summon-hp').value = _getalUit(v.statblok?.hp) ?? '';
  document.getElementById('summon-ac').value = v.statblok?.ac ?? '';
}

async function _roep(metgezelId) {
  if (_bezig) return;
  const id = window._lastCharId;
  if (!id) return;
  const v = (x) => document.getElementById(x)?.value?.trim() || '';
  const gekozen = document.getElementById('summon-wie')?.value || metgezelId;
  _bezig = true;
  try {
    const r = await api.post(`/characters/${id}/summons`, {
      metgezelId: gekozen, vorm: v('summon-vorm'), naam: v('summon-naam'),
      hp: v('summon-hp'), ac: v('summon-ac'),
      ...(_slotNiveau ? { slot: _slotNiveau } : {}),
    });
    window.app.closeModal();
    await summonBlok();
    window._showToast?.(`${ic('sparkles')} ${esc(r?.summon?.naam || 'Opgeroepen')}${r?.opKaart ? ' staat op de kaart' : ''}`);
  } catch (e) {
    window._showToast?.(e?.message || 'Dat lukte niet');
  } finally { _bezig = false; }
}

async function weg(summonId) {
  const id = window._lastCharId;
  if (!id) return;
  const s = _stand.summons.find(x => x.id === summonId);
  if (!confirm(`${s?.naam || 'Hem'} wegsturen?`)) return;
  try {
    await api.delete(`/characters/${id}/summons/${summonId}`);
    await summonBlok();
  } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
}

// Vanaf een kaartje in Naslag → Familiars, of vanuit een spreuk: roep déze op.
// De lijst laadt lui, net als in het blok zelf.
async function roepOp(metgezelId) {
  const id = window._lastCharId;
  if (!id) { window._showToast?.('Log in als speler om iemand op te roepen'); return; }
  await _laad(id);
  if (!_stand.aanbod.some(x => x.id === metgezelId)) {
    window._showToast?.('Die kun jij niet oproepen');
    return;
  }
  kies(metgezelId);
}

// Kan deze speler dit wezen oproepen? Voor de knop op een kaartje, die er niet
// hoort te staan als het antwoord nee is.
async function kan(metgezelId) {
  const id = window._lastCharId;
  if (!id) return false;
  if (!_stand.aanbod.length) await _laad(id);
  return _stand.aanbod.some(x => x.id === metgezelId);
}

// **Oproepen vanaf het kaartje dat hem geeft.** Een feature met de benefit
// *Roept op* krijgt op de tijdlijn een knop, en die weet alleen de naam van
// het wezen en van de feature — niet het id dat `_summonAanbod` eraan hing.
// Dat id hier opnieuw in elkaar zetten zou een tweede plek zijn die de vorm
// van die sleutel kent; dus zoeken we hem op in het aanbod, dat we toch al
// ophalen. Twee kaartjes die hetzelfde wezen oproepen blijven uit elkaar te
// houden doordat `geeft` de naam van de feature draagt.
async function roepOpVanKaart(wezen, viaNaam) {
  const id = window._lastCharId;
  if (!id) return;
  await _laad(id);
  const gezocht = String(wezen || '').toLowerCase();
  const via = String(viaNaam || '').toLowerCase();
  // Bij een keuze heet het aanbod naar de feature en staat het wezen bij de gedaantes.
  const kandidaten = _stand.aanbod.filter(x => (gezocht ? [x.naam, ...(x.vormen || []).map(v => v.naam)].some(n => String(n || '').toLowerCase() === gezocht)
    : String(x.geeft || '').toLowerCase() === via));
  const def = kandidaten.find(x => String(x.geeft || '').toLowerCase() === via) || kandidaten[0];
  if (!def) { window._showToast?.(`${esc(wezen || viaNaam)} staat niet in je aanbod`); return; }
  kies(def.id);
}

// Een feature uit de meegeleverde lijst (Primal Companion, Wild Companion) roept ook iemand
// op, alleen staat dat niet op het kaartje zelf. Hiermee krijgt hij toch zijn knop.
const vanFeature = (naam) => _stand.aanbod.find(x => x.soort === 'feature' && String(x.geeft || '').toLowerCase() === String(naam || '').toLowerCase()) || null;

async function roepOpMetSlot(metgezelId, slot) {
  const id = window._lastCharId;
  if (!id) return;
  await _laad(id);
  if (!_stand.aanbod.some(x => x.id === metgezelId)) return;
  kies(metgezelId, slot);
}

window.summons = { blok: summonBlok, kies, weg, roepOp, roepOpMetSlot, roepOpVanKaart, kan, laad: _laad, vanFeature, _roep, _wissel, _vormGewisseld };
window._summonBlok = summonBlok;
