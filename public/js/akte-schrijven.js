/**
 * akte-schrijven.js — een akte schrijven zonder Obsidian.
 *
 * De Meesterkamer kon een hoofdstuk alleen ínlezen (een .md kiezen) of in een
 * klein tekstvak plakken. Schrijven deed je elders, en dat is precies waarom er
 * tijdens het spelen een tweede venster openstond. Dit is een volwaardig
 * schrijfscherm: de tekst over de volle hoogte, een overzicht van de secties
 * ernaast, en een invoegbalk die de campagne kent.
 *
 * Dát laatste is het verschil met Obsidian: daar tik je een naam en hoop je dat
 * er een kaartje bij hoort. Hier kies je uit de kaartjes die er zijn, en wat je
 * invoegt is gegarandeerd gekoppeld — `[[Bram Kruik]]`, `![[<fileId>]]`, of een
 * regieblok dat naar een gevecht, een tabel of een vondst wijst.
 *
 * Het opgeslagen formaat blijft **markdown**. De regieblokken zijn
 * Obsidian-callouts (`> [!voorlezen]`), dus je kunt de tekst heen en weer
 * kopiëren zonder dat er iets sneuvelt — daar zijn ze voor gekozen. Zie
 * docs/voorstel-akteregie.md.
 */

import { api, campagneUitUrl } from './api.js?v=336';
import { maakConcept } from './bewaren.js?v=1';
import { maakAkteBewaarder } from './akte-bewaren.js?v=1';
import { zet, zetAlles, verschil } from './tekstvak.js?v=1';
import { openBlad, bladBewaar, bladWeg } from './akte-blad.js?v=3';
import { SOORTEN, draad, kleurRegels, landing, plat, slashBij, slashRijen, zoekIn } from './akte-tafel.js?v=2';

const esc  = s => window.app?.esc?.(s) ?? String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// In een inline handler (`onclick="f('…')"`) decodeert de browser eerst het
// attribuut en voert dan de JavaScript uit: `esc()` alleen laat een apostrof
// de string sluiten. Eerst JS-escapen, dan HTML. Zie scripts/onclick-escapen.js.
const escArg = s => esc(typeof s === 'string' ? s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') : s);
const icon = (...a) => window.icon(...a);

// ── De regieblokken ──────────────────────────────────────────────────────────
// Eén plek waar staat welke callouts we kennen, hoe ze heten en hoe ze eruit
// zien. De speel-kant (de lade) leest straks dezelfde lijst.
export const REGIE_BLOKKEN = {
  voorlezen: { label: 'Voorlezen', icon: 'quote',          hint: 'Wat je letterlijk voorleest aan tafel' },
  dm:        { label: 'Notitie',   icon: 'eye-off',        hint: 'Alleen voor jou — komt nooit op tafel' },
  gevecht:   { label: 'Gevecht',   icon: 'swords',         hint: 'Een encounter die je hier kunt starten' },
  tabel:     { label: 'Tabel',     icon: 'dice',           hint: 'Een tabel om hier te rollen' },
  buit:      { label: 'Buit',      icon: 'vault',          hint: 'Een vondst om hier te onthullen' },
  kaart:     { label: 'Kaart',     icon: 'castle',         hint: 'Een dungeonkaart om hier te openen' },
  rust:      { label: 'Rust',      icon: 'moon',           hint: 'Lange of korte rust' },
  kamer:     { label: 'Kamer',     icon: 'door-open',      hint: 'Een kamer van een dungeonkaart onthullen' },
  muziek:    { label: 'Muziek',    icon: 'music',          hint: 'Een nummer of afspeellijst via Spotify' },
  brief:     { label: 'Brief',     icon: 'mail',           hint: 'Een brief die je hier verstuurt' },
  check:     { label: 'Check',     icon: 'target',         hint: 'Een DC als aantekening — geen mechaniek' },
  // Een level-up hoort meestal bij een plek in het verhaal — het einde van een
  // beproeving, de terugkeer in de stad. Dan wil je 'm daar kunnen geven en
  // niet eerst naar het rustpaneel.
  levelup:   { label: 'Level omhoog', icon: 'sparkles',    hint: 'Zet voor de hele party een level-up klaar' },
  // Een missie hoort bij een plek in het verhaal: hier krijgen ze hem, hier
  // ronden ze hem af. Dat stond los in het missiebord, terwijl je het in je
  // hoofdstuk opschrijft.
  quest:     { label: 'Missie',    icon: 'pin',            hint: 'Een missie op het bord zetten of verderzetten — "Naam · voltooid"' },
  // Muziek is Spotify; dit is de bibliotheek van de campagne zelf — een
  // donderslag, een lied, het gekraak van een deur.
  geluid:    { label: 'Geluid',    icon: 'volume-2',       hint: 'Een geluid uit de bibliotheek — zet "loop" erachter om te blijven herhalen' },
  // Wat de plek zelf doet: de grond beeft, het water stijgt, een altaar zegent.
  // Dezelfde effecten als de Lair Actions van een encounter (lib/omgeving.js),
  // maar dan op een plek in het verhaal — ook buiten een gevecht.
  omgeving:  { label: 'Omgeving',  icon: 'mountain',       hint: 'Een omgevingseffect — "aardbeving" of "aardbeving · eigen tekst"' },
};

// ── De mediabibliotheek ──────────────────────────────────────────────────────
// Een geluid noem je bij zijn naam, net als een gevecht of een tabel. Daarvoor
// moet de lijst er zijn; hij wordt een keer opgehaald en daarna onthouden.
// Hij doet nog iets: in de tekst staat een bestand als `![[fileId]]` — zonder
// extensie, dus aan de naam is niet te zien of het een plaat of een geluid is.
// Het was daardoor altijd een plaat, en een geluid dus een kapot beeld.
let _media = null;
function _mediaLaden() {
  if (_media) return Promise.resolve(_media);
  return api.listMedia().then(r => (_media = r?.files || [])).catch(() => (_media = []));
}
function _mediaType(id) {
  return (_media || []).find(m => m.id === id)?.type || '';
}

// De kolommen van het missiebord, zoals je ze opschrijft. "Beschikbaar" is wat
// de party ziet liggen; dat is ook wat een blok zonder status doet.
const QUEST_STATUS = {
  verborgen:        { key: 'verborgen',     label: 'Verborgen' },
  beschikbaar:      { key: 'actief',        label: 'Beschikbaar' },
  actief:           { key: 'actief',        label: 'Beschikbaar' },
  aangevraagd:      { key: 'aangevraagd',   label: 'Aangevraagd' },
  'in uitvoering':  { key: 'in-uitvoering', label: 'In uitvoering' },
  'in-uitvoering':  { key: 'in-uitvoering', label: 'In uitvoering' },
  voltooid:         { key: 'voltooid',      label: 'Voltooid' },
  mislukt:          { key: 'mislukt',       label: 'Mislukt' },
};
// `Naam · status` uit elkaar halen. Staat er geen status, dan is het
// "Beschikbaar": dat is wat je in een akte het vaakst bedoelt — hier horen ze
// ervan.
function _questUitKop(kop) {
  const delen = String(kop || '').split(/\s*[·:|]\s*|\s+[-–]\s+/);
  const laatste = (delen[delen.length - 1] || '').trim().toLowerCase();
  const status = QUEST_STATUS[laatste];
  const naam = (status && delen.length > 1 ? delen.slice(0, -1).join(' · ') : String(kop || '')).trim();
  return { naam, status: status || QUEST_STATUS.beschikbaar, genoemd: !!status };
}

// ── Staat ────────────────────────────────────────────────────────────────────
let _ch       = null;     // aktesleutel
let _titel    = '';
let _tekst    = '';
let _akteVersie = null;   // welke versie van de tekst de lade voor zich heeft
let _bewaarder = null;    // zie akte-bewaren.js; alleen zolang het schrijfscherm openstaat
let _split     = false;   // schrijven én zien, naast elkaar (op een telefoon: alleen het perkament)
let _blad      = false;   // het blad met de eigenschappen van de akte (akte-blad.js) naast de tekst
let _splitTimer = null;
let _draadTimer = null;
let _uit       = null;    // AbortController: haalt bij het sluiten alle luisteraars weg
let _bron      = {};      // wat er in de campagne is, per soort blok (zie `_bronnenLaden`)
let _regels    = [];      // de gekleurde regels zoals ze nu getekend staan
let _slash     = null;    // de invoeglijst: { van, bron, rijen, plek }
let _acties    = false;   // echte knoppen (alleen in de lade tijdens het spelen)
let _potloden  = false;   // blokken bijstellen (schrijfscherm én lade)
let _encounters = null;   // lazy: naam → encounter
let _tabellen  = null;
let _vondsten  = null;

// Met de versie waarop je verder schreef erbij; klopt die niet meer, dan geeft de server een 409.
const _stuurTekst = (ch, tekst, basis) => api.put(`/meta/akte/${encodeURIComponent(ch)}/tekst`, { tekst, basis });
const _ta = () => document.getElementById('akte-schrijf-ta');

// ── Secties ──────────────────────────────────────────────────────────────────
// De `##`-koppen zijn de ruggengraat: ze delen het schrijfscherm op, ze worden
// de sectiestrook tijdens het spelen, en de importer maakt er sectiekoppen van.
function _secties(tekst) {
  const uit = [];
  const regels = String(tekst || '').split('\n');
  regels.forEach((r, i) => {
    const m = r.match(/^(#{1,6})\s+(.*)$/);
    if (m) uit.push({ niveau: m[1].length, titel: m[2].replace(/[[\]]/g, '').trim(), regel: i });
  });
  return uit;
}

// ── Opslaan ──────────────────────────────────────────────────────────────────
// Tijdens het schrijven, niet op een knop. Het bewaren zelf (kladje, opnieuw proberen, twee
// schermen) staat in akte-bewaren.js; hier staat alleen wat je ervan ziet.
const STATUS = { bewaard: 'bewaard', bezig: 'opslaan…', kladje: 'geen verbinding', vraag: 'wacht op jou', samen: 'samengevoegd' };
function _meld(stand, wat) {
  const el = document.getElementById('akte-schrijf-status');
  if (el) {
    el.textContent = STATUS[stand] || '';
    el.className = `akte-schrijf-status is-${stand}`;
    el.title = stand === 'kladje' ? `${wat?.message || 'Opslaan mislukt'} Je tekst staat als kladje in deze browser en gaat vanzelf alsnog weg.` : '';
  }
  if (stand === 'bewaard' && typeof wat === 'string') {
    _tekst = wat;
    // De client houdt zijn eigen meta bij; anders toont de Aktes-tab de oude tekst.
    const hk = window.app?.state?.meta?.hoofdstukken;
    if (hk && _ch) { hk[_ch] = hk[_ch] || {}; hk[_ch].tekst = wat; }
  }
  if (stand === 'samen') window._showToast?.('Samengevoegd met wat er op je andere scherm veranderde.');
}

// Het blad met instellingen gebruikt dezelfde regel bovenin. Van een veld ligt er geen kladje, dus
// daar zegt hij eerlijk dat het nog niet weg is.
function _meldBlad(stand, fout) {
  const el = document.getElementById('akte-schrijf-status');
  if (!el) return;
  if (stand === 'fout') window._showToast?.('Niet bewaard: ' + (fout?.message || 'geen verbinding.'));
  if (_bewaarder?.botst) return;   // die vraag gaat voor
  el.textContent = { bezig: 'opslaan…', klaar: 'bewaard', fout: 'niet bewaard' }[stand] || '';
  el.className = `akte-schrijf-status is-${stand === 'fout' ? 'kladje' : 'bewaard'}`;
  el.title = '';
  const a = window.app?.state?.meta?.hoofdstukken?.[_ch];
  if (stand === 'klaar' && a) { _titel = _kopVan(a) || _titel; document.querySelector('.akte-schrijf-titel').textContent = _titel; }
}
const _kopVan = (a) => a.num != null && a.title ? `Akte ${a.num} · ${a.title}` : [...new Set([a.short, a.title].filter(Boolean))].join(' · ');

// Op twee schermen dezelfde regel veranderd. Dat beslist de app niet: je ziet allebei de stukken.
function _vraagBotsing({ mijn, hun }) {
  const vak = document.getElementById('akte-botsing');
  if (!vak) return;
  const d = verschil(hun, mijn), rond = (t, van, tot) => {
    const v = t.lastIndexOf('\n', Math.max(0, van - 1)) + 1, e = t.indexOf('\n', tot);
    return t.slice(v, e < 0 ? t.length : e).slice(0, 1500) || '(weggehaald)';
  };
  const eind = d.van + d.tekst.length;
  vak.innerHTML = `
    <p><strong>Een ander scherm heeft hier ook geschreven.</strong> Welke tekst wil je houden?</p>
    <div class="at-botsing-paar">
      <div><h4>Hier</h4><pre>${esc(rond(mijn, d.van, eind))}</pre>
        <button class="dm-btn dm-btn-primary" onclick="window.akteSchrijven.botsingKies('mijn')">Houd deze</button></div>
      <div><h4>Op het andere scherm</h4><pre>${esc(rond(hun, d.van, d.tot))}</pre>
        <button class="dm-btn dm-btn-ghost" onclick="window.akteSchrijven.botsingKies('hun')">Neem deze</button></div>
    </div>`;
  vak.hidden = false;
}

// ── Invoegen ─────────────────────────────────────────────────────────────────
// Alles gaat door één deur: tekst op de cursorpositie, of in plaats van wat er geselecteerd staat.
// `zet` laat de browser het intikken, dus Ctrl+Z haalt het ook weer weg.
function _voegIn(tekst, opties = {}) {
  const ta = _ta();
  if (!ta) return;
  _voegOp(ta.selectionStart, ta.selectionEnd, tekst, opties);
}
function _voegOp(van, tot, tekst, opties = {}) {
  const ta = _ta();
  if (!ta) return;
  const l = landing(ta.value, van, tot, tekst, opties);
  zet(ta, l.van, l.tot, l.tekst);
  const c = Math.min(l.cursor, ta.value.length);
  ta.setSelectionRange(c, c);
  _naarCursor();
}

function _blokTekst(soort, kop = '', inhoud = '') {
  const regels = [`> [!${soort}]${kop ? ' ' + kop : ''}`];
  // Geen inhoud betekent geen lege `>`-regel eronder: een blok dat alleen naar
  // een gevecht of een tabel wijst is af met zijn kop.
  if (String(inhoud || '').trim()) {
    for (const r of String(inhoud).split('\n')) regels.push('> ' + r);
  }
  return regels.join('\n');
}

// ── Kiezers ──────────────────────────────────────────────────────────────────
// Een lijstje in het gedeelde venster, met een zoekveld. Bewust niet de
// datalist-aanpak van de Meesterkamer: je zoekt hier iets op om het ín een
// zin te zetten, dus je wilt zien wat er is.
function _kiezer(titel, rijen, opPick, leegTekst = 'Niets gevonden.') {
  window.app.openModal(titel, '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="pb-zoek-rij">
        ${icon('search', { cls: 'pb-zoek-icoon' })}
        <input class="dm-input" id="akte-kies-zoek" autofocus placeholder="Zoeken…"
               oninput="window.akteSchrijven._filter(this.value)">
      </div>
      <div class="pb-entity-list" id="akte-kies-lijst">
        ${rijen.length ? rijen.map((r, i) => `
          <button class="pb-entity-item" data-name="${esc((r.naam || '').toLowerCase())}"
                  onclick="window.akteSchrijven._pick(${i})">
            <span class="pb-entity-icon">${icon(r.icoon || 'hexagon')}</span>
            <span class="pb-entity-name">${esc(r.naam)}${r.bij ? ` <span class="dm-hint">· ${esc(r.bij)}</span>` : ''}</span>
          </button>`).join('') : `<p class="dm-hint">${esc(leegTekst)}</p>`}
      </div>
    </div>`);
  window.akteSchrijven._rijen = rijen;
  window.akteSchrijven._opPick = opPick;
}

// ── Voorbeeld ────────────────────────────────────────────────────────────────
// Kijkstand, geen tweede editor — zelfde afspraak als bij de opmaakbalk op een
// kaartje. De callouts worden hier al kaders, zodat je ziet wat je maakt.
// Een `|`-tabel. Markdown kent er één vorm: koprij, streepjesrij, dan de rest.
// `mdToHtml` doet ze niet (dat is de renderer van een kaartje-tekst), maar een
// akte staat er vol mee — dobbeltabellen vooral.
function _tabelHtml(regels) {
  const cellen = (r) => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const kop = cellen(regels[0]);
  const rijen = regels.slice(2).map(cellen);
  // Staat er een dobbelsteen in de eerste kolomkop ("1d4", "d100"), dan is dit
  // een worptabel. We zetten het erbij zodat de speel-kant er straks een
  // worpknop aan kan hangen; in de editor verandert er niets aan.
  const dobbel = (kop[0] || '').match(/\b(\d*d\d+)\b/i);
  const tabel = `<table class="akte-tabel"${dobbel ? ` data-dobbel="${esc(dobbel[1].toLowerCase())}"` : ''}>
    <thead><tr>${kop.map(c => `<th>${window.app.mdToHtml(c).replace(/<\/?p>/g, '')}</th>`).join('')}</tr></thead>
    <tbody>${rijen.map(r => `<tr>${r.map(c => `<td>${window.app.mdToHtml(c).replace(/<\/?p>/g, '')}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
  if (!dobbel || !(_acties || _potloden)) return tabel;

  // Een worptabel krijgt twee knoppen, en die staan bewust aan verschillende
  // kanten van de afspraak: **rollen** hoort bij het spelen (`_acties`),
  // **bewaren** bij het voorbereiden (`_potloden`) — zelfde verdeling als de
  // plus bij een naam zonder kaartje en het oogje bij een geheim.
  //
  // Bewaren maakt er een tafel van in de bibliotheek, zodat je hem in een
  // volgende akte niet opnieuw hoeft over te tikken. De tabel in de tekst
  // blijft staan zoals hij staat: dit is een kopie, geen verhuizing — anders
  // verandert het opslaan stilzwijgend je hoofdstuk.
  const ruw = esc(JSON.stringify(regels));
  return `<div class="akte-worptabel" data-regels="${ruw}">
    ${tabel}
    <div class="akte-worptabel-balk">
      ${_acties ? `<button class="dm-btn dm-btn-primary dm-btn-sm"
        onclick="window.akteSchrijven.rolInlineTabel(this)">${icon('dice')} Rollen</button>` : ''}
      ${_potloden ? `<button class="dm-btn dm-btn-ghost dm-btn-sm"
        onclick="window.akteSchrijven.bewaarInlineTabel(this)"
        title="Zet deze tabel als tafel in de bibliotheek, om later te hergebruiken">${icon('save')} Bewaren als tafel</button>` : ''}
      <span class="akte-worptabel-uitslag" hidden></span>
    </div>
  </div>`;
}

// `![[iets]]` — in Obsidian een ingesloten bestand. Is het een id dat wij
// kennen, dan tonen we het beeld; is het een bestandsnaam uit een vault, dan
// hebben wij dat bestand niet en wordt het een **slot**: de naam blijft staan,
// met een knop om er een bestand uit de bibliotheek aan te hangen. Zo kun je
// een hoofdstuk uit Obsidian plakken en de beelden er daarna bij zoeken,
// zonder eerst een import te draaien.
const _AUDIO = /\.(mp3|wav|m4a|ogg)$/i;
// `![[bestand|Bijschrift]]` — dezelfde pipe als in Obsidian. Er was geen enkele
// manier om vanuit een akte een bijschrift bij een beeld te zetten: `toonBeeld`
// stuurde overal een lege caption mee, en het logboek en de speler kregen dus
// een plaatje zonder onderschrift.
function _embedHtml(ruw) {
  const pijp = String(ruw).indexOf('|');
  const bijschrift = pijp >= 0 ? String(ruw).slice(pijp + 1).trim() : '';
  const naam = (pijp >= 0 ? String(ruw).slice(0, pijp) : String(ruw)).trim();
  const isAudio = _AUDIO.test(naam) || _mediaType(naam) === 'audio';
  const isId = /^[A-Za-z0-9_-]{8,}$/.test(naam) && !/\.[a-z0-9]{2,4}$/i.test(naam);
  if (isId) {
    if (isAudio) {
      // Hier staat geen knop: een geluid dat de hele party moet horen gaat via
      // het **Geluid**-blok, dat het bij naam uit de bibliotheek haalt. Dit is
      // het bestand zelf, om het zelf even terug te luisteren.
      return `<figure class="akte-embed akte-embed--audio"><audio controls src="/api/files/${esc(naam)}"></audio>
        ${bijschrift ? `<figcaption class="akte-embed-bijschrift">${esc(bijschrift)}</figcaption>` : ''}</figure>`;
    }
    // In de speelstand is een beeld iets dat je **toont**: dezelfde weg als de
    // regie-balk (de verborgen sessielog-entry van deze akte), zodat het ook in
    // het logboek en de carrousel van de speler terechtkomt.
    const knop = _acties
      ? `<button class="dm-btn dm-btn-primary dm-btn-sm akte-beeld-knop"
           onclick="window.akteSchrijven.toonBeeld('${escArg(naam)}', this, '${escArg(bijschrift)}')">${icon('eye')} Toon aan spelers</button>`
      : '';
    return `<figure class="akte-embed"><img src="/api/files/${esc(naam)}" alt="${esc(bijschrift)}" loading="lazy"
         onerror="this.closest('.akte-embed').classList.add('akte-embed--stuk')">${knop}
      ${bijschrift ? `<figcaption class="akte-embed-bijschrift">${esc(bijschrift)}</figcaption>` : ''}</figure>`;
  }
  return `<div class="akte-embed akte-embed--slot">
    <span class="akte-embed-naam">${icon(isAudio ? 'volume-2' : 'image')} ${esc(naam)}</span>
    <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.akteSchrijven.koppelBeeld('${escArg(naam)}')">
      ${icon('folder-open')} Bestand kiezen</button>
  </div>`;
}

// Een DC in de lopende tekst. Een hoofdstuk schrijft die zoals je hem uitspreekt
// — "een *DC12 Religion check*" — en niet als los blok. Die maken we zichtbaar
// als chip, want tijdens het spelen is dat het getal waar je naar zoekt. Het
// blijft een **aantekening**: er wordt niets gerold en niets bijgehouden,
// zelfde regel als bij de loot-DC.
const _DC = /\bDC\s?(\d{1,2})\s*([A-Z][a-zA-Z' ]{2,24}?)?\s*(check|save|saving throw)?\b/g;
function _dcChips(html) {
  return html.replace(_DC, (heel, getal, vaardigheid, soort) => {
    const rest = [vaardigheid && vaardigheid.trim(), soort].filter(Boolean).join(' ');
    return `<span class="akte-dc" title="Een aantekening — er wordt hier niets gerold">DC ${getal}${rest ? ' ' + rest : ''}</span>`;
  });
}

// Een kaartje-verwijzing wordt in de speelstand een **knop**. `mdToHtml` maakt
// er al een link van en zet er `wikilink--dicht` op zodra de party het kaartje
// nog niet kent — precies de toestand die wij nodig hebben. We hangen de
// onthulknoppen erachter in plaats van de link zelf over te doen: dan blijft er
// één plek die weet hoe een wikilink eruitziet.
const _LINK = /<a class="wikilink([^"]*)"[^>]*?_openDetail\('([a-z]+)','([^']+)'\)[^>]*>([^<]*)<\/a>/g;
// Een naam die nog geen kaartje heeft. `mdToHtml` laat die voor de DM als
// `[[haakjes]]` staan — dat is het signaal "hier hoort nog iets bij". Tijdens
// het schrijven wil je hem dan ook meteen kunnen aanmaken, al is het maar als
// leeg kaartje dat je later invult.
const _LINK_ONBEKEND = /<span class="wikilink-unknown">\[\[([^<\]]+)\]\]<\/span>/g;
function _linkKnoppen(html) {
  html = html.replace(_LINK_ONBEKEND, (heel, naam) => _potloden
    ? `<span class="akte-link akte-link--nieuw">${heel}<button class="akte-act akte-act--nieuw"
         title="Kaartje aanmaken voor “${esc(naam)}”"
         onclick="window.akteSchrijven.maakPlaceholder('${escArg(naam)}')">${icon('plus')}</button></span>`
    : heel);
  if (!_acties) return html;   // verder alleen knoppen tijdens het spelen
  return html.replace(_LINK, (heel, klassen, type, id, naam) => {
    // Een kaartje dat de party al kent kan nog wél geheimen hebben; dan blijft
    // het slotje staan. Verder geen knop als er niets te doen valt — anders
    // staan er in dit hoofdstuk eenenveertig vinkjes door de tekst heen.
    const idx = Object.values(window._entityNameIndex || {}).find(x => x.id === id) || {};
    const dichtGeheim = (idx.geheimTotaal || 0) > (idx.geheimOnthuld || 0);
    const slot = dichtGeheim
      ? `<button class="akte-act akte-act--geheim" title="Geheimen van dit kaartje"
           onclick="window.akteSchrijven.geheimen('${type}','${id}')">${icon('lock')}</button>`
      : '';
    if (!/wikilink--dicht/.test(klassen)) {
      // Kent de party hem al, dan viel er niets meer te doen — en juist dáár
      // zat de DM op onthullen te klikken om hun aandacht ergens op te
      // richten. Een belletje doet dat zonder bijwerkingen: geen logboekregel,
      // geen zichtbaarheid die verandert, alleen een tik op de schouder.
      const bel = `<button class="akte-act akte-act--herinner" title="Even herinneren — de spelers krijgen een verwijzing naar dit kaartje"
          onclick="window.akteSchrijven.herinner('${type}','${id}',this)">${icon('bell-ring')}</button>`;
      return `<span class="akte-link" data-id="${id}">${heel}${bel}${slot}</span>`;
    }
    return `<span class="akte-link" data-id="${id}">${heel}<button class="akte-act akte-act--onthul" title="Onthullen voor de party"
        onclick="window.akteSchrijven.onthul('${type}','${id}','visible',this)">${icon('eye')}</button>
      <button class="akte-act akte-act--vaag" title="Vaag onthullen — de party ziet dat er iets is"
        onclick="window.akteSchrijven.onthul('${type}','${id}','vague',this)">${icon('eye-off')}</button>${slot}</span>`;
  });
}

// Een gewone markdown-link `[Stirge](https://roll20.net/…)`. `mdToHtml` doet er
// niets mee (die kent alleen `[[wikilinks]]`), dus stond de hele URL in de
// lopende tekst. In een akte zijn dit bijna altijd **monsters en spreuken** uit
// een compendium — precies waar de importer ooit de encounters uit haalde.
// Hier worden het chips: klikken opent de bron, en kennen we het wezen in de
// monsterbibliotheek, dan opent de knop ernaast het statblok. Aan tafel wil je
// dat blad, niet een tabblad in je browser.
// Alleen deze twee adressen gáán over een wezen. Een roll20-compendiumlink kan
// net zo goed een spreuk of een bijl zijn ([Battleaxe+1] staat er ook zo in),
// dus die krijgt geen statblok-knop — alleen de link.
const _MONSTERBRON = /(dndbeyond\.com\/monsters|5e\.tools\/bestiary)/i;
const _MDLINK = /\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g;
function _externeLinks(md) {
  return md.replace(_MDLINK, (heel, label, url) => {
    // Het label komt uit al gerenderde HTML: `*Pass without Trace*` is daar al
    // `<em>…</em>`. De tags eruit, anders staan ze als tekst in de chip.
    const naam = label.replace(/<[^>]+>/g, '').replace(/[*_]/g, '').trim();
    const monster = _MONSTERBRON.test(url);
    const knop = (monster && _acties)
      ? `<button class="akte-act akte-act--statblok" title="Statblok openen"
           onclick="window.akteSchrijven.statblok('${escArg(naam)}', this)">${icon('skull')}</button>`
      : '';
    return `<span class="akte-bron${monster ? ' akte-bron--monster' : ''}"><a href="${esc(url)}" target="_blank" rel="noopener"
      title="${esc(url)}">${esc(naam)}</a>${knop}</span>`;
  });
}

function _prozaHtml(md) {
  // Ná `mdToHtml`, niet ervoor: die escapet `<` en `>` in zijn invoer, dus een
  // span die je er vooraf in zet komt er als zichtbare tekst weer uit. De
  // markdown-link zelf laat hij ongemoeid, dus het patroon staat er dan nog.
  const html = _externeLinks(_dcChips(window.app.mdToHtml(md)));
  // De plus bij een onbekende naam hoort bij het voorbereiden, de oogjes bij
  // het spelen — dus de bewerking draait zodra een van beide aanstaat.
  return (_acties || _potloden) ? _linkKnoppen(html) : html;
}

// Alles wat geen callout is: eerst de blokvormen (tabel, lijst, embed), de rest
// naar `mdToHtml`.// Alles wat geen callout is: eerst de blokvormen (tabel, lijst, embed), de rest
// naar `mdToHtml`. Die kent de wikilinks en de opmaak van de rest van de app.
function _gewoonHtml(regels, offset = 0) {
  const uit = [];
  let buffer = [], bufBegin = 0;
  // Elk stuk draagt de bronregel waar het begint. Daar loopt het voorbeeld op
  // mee met het tekstvak, en daarop springt een klik in het voorbeeld terug
  // naar de juiste plek in de tekst.
  const anker = (html, regel) => html.replace(/^\s*<([a-z][a-z0-9]*)/i, (m, tag) => `<${tag} data-akteregel="${offset + regel}"`);
  const leeg = () => { if (buffer.join('').trim()) uit.push(anker(_prozaHtml(buffer.join('\n')), bufBegin)); buffer = []; };
  for (let i = 0; i < regels.length; i++) {
    const r = regels[i];
    // Een witregel sluit de alinea af. Dat deed `mdToHtml` ook al (hij maakt er
    // twee <p>'s van), maar dan hing er één anker aan een half hoofdstuk.
    if (!r.trim()) { leeg(); continue; }
    // Koppen zelf tekenen: `mdToHtml` gaat tot drie hekjes, en juist de
    // diepere niveaus dragen hier de scènes (`###### Madame Ursula`).
    const kop = r.match(/^(#{1,6})\s+(.*)$/);
    if (kop) {
      leeg();
      const n = kop[1].length;
      uit.push(anker(`<h${n} class="akte-kop akte-kop--n${n}">${window.app.mdToHtml(kop[2]).replace(/<\/?p>/g, '')}</h${n}>`, i));
      continue;
    }
    const embed = r.match(/^\s*!\[\[([^\]]+?)\]\]\s*$/);
    if (embed) { leeg(); uit.push(anker(_embedHtml(embed[1]), i)); continue; }
    if (/^\s*\|.*\|\s*$/.test(r) && /^\s*\|[\s:|-]+\|\s*$/.test(regels[i + 1] || '')) {
      leeg();
      const tabel = [], i0 = i;
      while (i < regels.length && /^\s*\|.*\|\s*$/.test(regels[i])) tabel.push(regels[i++]);
      i--;
      uit.push(anker(_tabelHtml(tabel), i0));
      continue;
    }
    if (/^\s*[-*]\s+/.test(r)) {
      leeg();
      const items = [], i0 = i;
      while (i < regels.length && /^\s*[-*]\s+/.test(regels[i])) items.push(regels[i++].replace(/^\s*[-*]\s+/, ''));
      i--;
      uit.push(anker(`<ul class="akte-lijst">${items.map(it => `<li>${_prozaHtml(it).replace(/<\/?p>/g, '')}</li>`).join('')}</ul>`, i0));
      continue;
    }
    // Genummerd: een reeks die op volgorde gebeurt ("1. De wacht draait zich om").
    if (/^\s*\d+[.)]\s+/.test(r)) {
      leeg();
      const items = [], i0 = i;
      while (i < regels.length && /^\s*\d+[.)]\s+/.test(regels[i])) items.push(regels[i++].replace(/^\s*\d+[.)]\s+/, ''));
      i--;
      uit.push(anker(`<ol class="akte-lijst akte-lijst--nr">${items.map(it => `<li>${_prozaHtml(it).replace(/<\/?p>/g, '')}</li>`).join('')}</ol>`, i0));
      continue;
    }
    // Een citaat zonder `[!soort]`: gewoon aangehaalde tekst — een spreuk in
    // een boek, een regel uit een lied. Geen knop, wel een streep ernaast.
    if (/^\s*>\s?/.test(r) && !/^\s*>\s*\[!/.test(r)) {
      leeg();
      const items = [], i0 = i;
      while (i < regels.length && /^\s*>\s?/.test(regels[i]) && !/^\s*>\s*\[!/.test(regels[i])) {
        items.push(regels[i++].replace(/^\s*>\s?/, ''));
      }
      i--;
      uit.push(anker(`<blockquote class="akte-citaat">${_prozaHtml(items.join('\n'))}</blockquote>`, i0));
      continue;
    }
    // `---` op een eigen regel: een sprong in tijd of plaats binnen een scène.
    if (/^\s*-{3,}\s*$/.test(r)) { leeg(); uit.push(anker('<hr class="akte-breuk">', i)); continue; }
    if (!buffer.length) bufBegin = i;
    buffer.push(r);
  }
  leeg();
  return uit.join('\n');
}

// De knop die bij een regieblok hoort. Elk blok doet precies wat het gelijk-
// namige staptype in de regie-balk doet — dezelfde aanroep, andere plek.
function _blokActie(soort, kop, body) {
  const arg = esc(String(kop || '').replace(/'/g, "\\'"));
  const knop = (fn, label, ico) =>
    `<button class="dm-btn dm-btn-primary dm-btn-sm regie-blok-knop"
       onclick="window.akteSchrijven.${fn}('${arg}', this)">${icon(ico)} ${label}</button>`;
  if (soort === 'gevecht')   return knop('startGevecht', 'Start gevecht', 'swords');
  if (soort === 'tabel')     return knop('rolTabel', 'Rollen', 'dice');
  if (soort === 'buit')      return knop('onthulBuit', 'Onthullen', 'vault');
  if (soort === 'kaart')     return knop('openKaart', 'Openen', 'castle');
  if (soort === 'rust')      return knop('startRust', 'Rust starten', 'moon');
  if (soort === 'levelup')   return knop('geefLevelUp', 'Klaarzetten', 'sparkles');
  if (soort === 'kamer')     return knop('onthulKamer', 'Onthullen', 'eye');
  if (soort === 'geluid')    return knop('laatHoren', 'Laat horen', 'volume-2');
  if (soort === 'omgeving')  return knop('startOmgeving', 'Op tafel', 'mountain');
  if (soort === 'quest') {
    // De knop zegt waar hij hem heen zet: "Naar Voltooid" is wat je doet, en
    // zonder status is het "Beschikbaar maken".
    const q = _questUitKop(kop);
    return knop('zetQuest', q.genoemd ? `Naar ${q.status.label}` : 'Beschikbaar maken', 'pin');
  }
  if (soort === 'muziek')    return knop('startMuziek', 'Afspelen', 'play');
  if (soort === 'brief') {
    const tekst = esc(body.join('\n').replace(/'/g, "\\'").replace(/\n/g, '\\n'));
    return `<button class="dm-btn dm-btn-primary dm-btn-sm regie-blok-knop"
      onclick="window.akteSchrijven.stuurBrief('${arg}','${tekst}', this)">${icon('mail')} Versturen</button>`;
  }
  if (soort === 'voorlezen') {
    // De tekst van het blok zelf gaat mee; die staat niet in de kop.
    const tekst = esc(body.join('\n').replace(/'/g, "\\'").replace(/\n/g, '\\n'));
    return `<button class="dm-btn dm-btn-primary dm-btn-sm regie-blok-knop"
      onclick="window.akteSchrijven.naarTafel('${tekst}', this)">${icon('monitor')} Op tafel</button>`;
  }
  return '';
}

export function regieNaarHtml(md, { acties } = {}) {
  // De lade tijdens het spelen gebruikt dezelfde renderer als het
  // schrijfscherm; alleen zegt hij zélf of de knoppen aan moeten.
  // `acties` staat alleen aan in de lade — daar speel je. In het schrijfscherm
  // kijk je (met de potloden om een blok bij te stellen): een oogje is klein en
  // je bent aan het voorbereiden, niet aan het onthullen.
  _acties = !!acties;
  _potloden = acties === undefined ? _split : !!acties;
  const regels = String(md || '').split('\n');
  const uit = [];
  let i = 0;
  while (i < regels.length) {
    const m = regels[i].match(/^>\s*\[!([a-z-]+)\]\s*(.*)$/i);
    if (m) {
      const soort = m[1].toLowerCase();
      const kop   = m[2].trim();
      const body  = [];
      // De regel waar dit blok staat. Twee blokken van dezelfde soort zonder
      // kop ("> [!voorlezen]") waren uit elkaar niet te houden: het potlood
      // bewerkte dan altijd de eerste. Een regelnummer is wél uniek.
      const blokRegel = i;
      const bodyBegin = i + 1;
      i++;
      while (i < regels.length && /^>\s?/.test(regels[i])) { body.push(regels[i].replace(/^>\s?/, '')); i++; }
      const blok = REGIE_BLOKKEN[soort];
      uit.push(`<div class="regie-blok regie-blok--${esc(soort)}" data-akteregel="${blokRegel}">
        <div class="regie-blok-kop">
          ${icon(blok?.icon || 'hexagon')} ${esc(kop || blok?.label || soort)}
          ${_acties ? _blokActie(soort, kop, body) : ''}
          ${_potloden ? `<button class="akte-act akte-act--blokpen" title="Dit blok bijstellen"
            onclick="window.akteSchrijven.blokBewerk('${soort}','${escArg(kop)}',${blokRegel})">${icon('pencil')}</button>` : ''}
        </div>
        ${body.length ? `<div class="regie-blok-body">${_gewoonHtml(body, bodyBegin)}</div>` : ''}
        <div class="regie-blok-uitslag" hidden></div>
      </div>`);
      continue;
    }
    // Gewone regels tot de volgende callout.
    const blokRegels = [];
    const vanaf = i;
    while (i < regels.length && !/^>\s*\[!/.test(regels[i])) { blokRegels.push(regels[i]); i++; }
    const html = _gewoonHtml(blokRegels, vanaf);
    if (html.trim()) uit.push(html);
  }
  return uit.join('\n');
}

// ── De rode draad ────────────────────────────────────────────────────────────
// Links per sectie wat erin zit, en een rood puntje bij wat nog niet af is.
const _TEKEN_ICOON = { beeld: 'image' };
let _draad = [];
const _openAlles = () => _draad.flatMap(s => s.open);

function _tekenSecties() {
  const host = document.getElementById('akte-schrijf-secties');
  if (!host) return;
  const tekst = _ta()?.value ?? _tekst;
  _draad = draad(tekst, _ctx());
  const secties = _secties(tekst);
  const vanRegel = new Map(_draad.map(s => [s.niveau ? s.regel : -1, s]));
  const extra = (s) => {
    if (!s) return '';
    const per = new Map();
    for (const t of s.tekens) { const p = per.get(t.soort); p ? p.n++ : per.set(t.soort, { ...t, n: 1 }); }
    const tekens = [...per.values()].map(t => {
      const b = REGIE_BLOKKEN[t.soort], naam = b?.label || (t.soort === 'beeld' ? 'Beeld' : t.soort);
      return `<button class="at-tk at-blok--${esc(t.soort)}" title="${esc(naam)}${t.n > 1 ? ` (${t.n})` : t.wat ? `: ${esc(t.wat)}` : ''}"
        onclick="window.akteSchrijven.naarSectie(${t.regel})">${icon(b?.icon || _TEKEN_ICOON[t.soort] || 'hexagon')}${t.n > 1 ? `<i>${t.n}</i>` : ''}</button>`;
    }).join('');
    return tekens ? `<span class="at-tekens">${tekens}</span>` : '';
  };
  const punt = (s) => s?.open.length
    ? `<button class="at-punt" title="${esc(s.open.map(_openTekst).join('\n'))}" onclick="window.akteSchrijven.naarSectie(${s.open[0].regel})"><i></i></button>` : '';
  const voor = vanRegel.get(-1);
  host.innerHTML = (voor ? `<div class="at-sectie"><button class="akte-sectie-knop" onclick="window.akteSchrijven.naarSectie(0)">Begin</button>${punt(voor)}${extra(voor)}</div>` : '')
    + (secties.length
      ? secties.map((s, i) => {
          const d = vanRegel.get(s.regel);
          return `<div class="at-sectie at-sectie--n${s.niveau}" draggable="true" data-sectie="${i}" data-regel="${s.regel}">
            <button class="akte-sectie-knop" onclick="window.akteSchrijven.naarSectie(${s.regel})">${esc(s.titel || '(zonder titel)')}</button>${punt(d)}${extra(d)}</div>`;
        }).join('') + `<div class="akte-sectie-eind" data-sectie="${secties.length}"></div>`
      : `<p class="dm-hint">Nog geen secties.</p>`);
  _sectiesSlepen(host, secties);
  _merkSectie();
  const n = _openAlles().length;
  document.querySelectorAll('[data-at-open]').forEach(el => { el.textContent = n || ''; el.hidden = !n; });
}

const _openTekst = (o) => o.soort === 'naam' ? `${o.wat}: nog geen kaartje`
  : o.soort === 'bestand' ? `${o.wat.split('|')[0]}: nog geen bestand`
  : o.wat ? `${REGIE_BLOKKEN[o.blok]?.label || o.blok} "${o.wat}": niet gevonden` : `${REGIE_BLOKKEN[o.blok]?.label || o.blok}: nog niets gekozen`;

// In welke sectie sta je? Die krijgt een streepje, en schuift mee in beeld.
function _merkSectie() {
  const host = document.getElementById('akte-schrijf-secties'), ta = _ta();
  if (!host || !ta) return;
  const regel = ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
  let hier = null;
  host.querySelectorAll('[data-regel]').forEach(el => { el.classList.remove('is-hier'); if (+el.dataset.regel <= regel) hier = el; });
  hier?.classList.add('is-hier');
}

// ── Wat er in de campagne is ─────────────────────────────────────────────────
// Voor de invoeglijst en voor het rode puntje. Eén keer ophalen bij het openen; zolang iets er
// nog niet is weten we het niet, en dan zeggen we ook niet dat het ontbreekt.
const _SOORT_ICOON = { personages: 'user', locaties: 'map-pin', organisaties: 'building', voorwerpen: 'package', documenten: 'scroll-text' };
const _SOORT_NAAM  = { personages: 'personage', locaties: 'locatie', organisaties: 'organisatie', voorwerpen: 'voorwerp', documenten: 'document' };
let _namen = null, _naslag = null;
async function _bronnenLaden() {
  const ch = _ch, haal = (p, f) => p.then(f).catch(() => {});
  const lijst = (x, k) => Array.isArray(x) ? x : (x?.[k] || []);
  _bron = { rust: ['Lange rust · herberg', 'Lange rust · veld', 'Korte rust'].map((naam, i) => ({ naam, kop: ['lang · herberg', 'lang · veld', 'kort'][i] })) };
  _namen = _naslag = null;
  const wachten = [
    haal(Promise.all(Object.keys(_SOORT_ICOON).map(t => api.listEntities(t))), (alle) => {
      _bron.kaartje = alle.flatMap((l, i) => { const t = Object.keys(_SOORT_ICOON)[i]; return (l || []).map(e => ({ naam: e.name || '', bij: _SOORT_NAAM[t], icoon: _SOORT_ICOON[t] })); })
        .filter(e => e.naam).sort((a, b) => a.naam.localeCompare(b.naam));
      _namen = new Set(_bron.kaartje.map(e => plat(e.naam)));
    }),
    haal(api.listEncounters(), (l) => { _bron.gevecht = lijst(l, 'encounters').map(e => ({ naam: e.name || 'Gevecht' })); }),
    haal(api.listTables(), (l) => { _bron.tabel = lijst(l, 'tables').map(t => ({ naam: t.name || 'Tabel' })); }),
    haal(api.lootEvents(), (l) => { _bron.buit = lijst(l, 'events').filter(v => !v.sjabloon).map(v => ({ naam: v.naam || 'Vondst' })); }),
    haal(api.listDungeons(), (l) => {
      _bron.kaart = (l || []).map(k => ({ naam: k.name || 'Kaart' }));
      _bron.kamer = (l || []).flatMap(k => (k.rooms || []).filter(r => r.name).map(r => ({ naam: `${k.name} · ${r.name}` })));
    }),
    haal(api.omgevingPresets(), (c) => { _bron.omgeving = (c?.presets || []).filter(p => p.id !== 'eigen').map(p => ({ naam: p.label, kop: p.id, icoon: p.icoon })); }),
    haal(api.listQuests(window._activeGroupId || null), (l) => { _bron.quest = (l || []).map(q => ({ naam: q.title || 'Missie' })); }),
    _mediaLaden().then((l) => { _bron.geluid = l.filter(m => m.type === 'audio').map(m => ({ naam: m.naam || m.id })); }),
    // Een feat of een spell is geen kaartje, maar `[[Fireball]]` werkt wel.
    haal(Promise.all([window.spreuken?.alle?.() ?? [], window.vaardigheden?.namen?.() ?? []]), ([sp, hb]) => {
      _naslag = new Set([...(sp || []).map(x => plat(x.name)), ...(hb || []).map(x => plat(x.naam))]);
    }),
  ];
  await Promise.all(wachten);
  if (ch === _ch) _herteken();
}

function _ctx() {
  const heeft = (id, naam) => _bron[id] ? !!_vindOpNaam(_bron[id].map(b => ({ name: b.naam })), naam) : null;
  return {
    kent: (naam) => _namen?.has(plat(naam)) || _naslag?.has(plat(naam)) || (_namen && _naslag ? false : null),
    bestand: (ruw) => {
      const naam = ruw.split('|')[0].trim();
      return !_media || _media.some(m => m.id === naam) ? null : /\.[a-z0-9]{2,4}$/i.test(naam) ? false : null;
    },
    geluid: (id) => _AUDIO.test(id) || _mediaType(id) === 'audio',
    // Dezelfde vergelijking als de knoppen tijdens het spelen, anders zegt het puntje iets anders.
    klopt: (soort, kop) => {
      if (soort === 'muziek') return !/…/.test(kop) && !!kop;
      if (!['gevecht', 'tabel', 'buit', 'kaart', 'kamer', 'quest', 'geluid'].includes(soort)) return null;
      if (!kop) return false;
      if (soort === 'quest') return heeft('quest', _questUitKop(kop).naam);
      if (soort === 'geluid') return heeft('geluid', kop.replace(/\s*[·:|]?\s*\b(loop|herhaal)\b\s*/i, '').trim());
      if (soort === 'kamer') {
        const [kaart, kamer] = kop.split(/\s*[·:>|–-]\s*/);
        if (!_bron.kamer) return null;
        return heeft('kaart', kaart) && (!kamer || _bron.kamer.some(b => plat(b.naam.split(' · ').slice(1).join(' · ')).includes(plat(kamer))));
      }
      return heeft(soort, kop);
    },
  };
}

// ── Secties verslepen ────────────────────────────────────────────────────────
// Een scène verplaatsen was knippen en plakken door 27 kB tekst. Hier sleep je
// hem in de zijbalk, en verhuizen doet precies wat je zelf zou doen: de regels
// van die kop tot de volgende kop van hetzelfde niveau, mét wat eronder hangt.
// Er wordt niets geparseerd en niets herschreven — alleen verschoven. Daarom
// kan deze ingreep je tekst ook niet stilletjes veranderen.
function _sectieBereik(regels, secties, i) {
  const s = secties[i];
  const start = s.regel;
  let eind = regels.length;
  for (let j = i + 1; j < secties.length; j++) {
    if (secties[j].niveau <= s.niveau) { eind = secties[j].regel; break; }
  }
  return [start, eind];
}

function _sectiesSlepen(host, secties) {
  let bron = null;
  host.querySelectorAll('[data-sectie]').forEach(el => {
    el.addEventListener('dragstart', (e) => {
      if (!el.classList.contains('at-sectie')) return;
      bron = Number(el.dataset.sectie);
      el.classList.add('akte-sectie-knop--sleept');
      try { e.dataTransfer.setData('text/plain', String(bron)); e.dataTransfer.effectAllowed = 'move'; } catch {}
    });
    el.addEventListener('dragend', () => {
      host.querySelectorAll('.akte-sectie-knop--sleept, .akte-sectie-doel')
        .forEach(x => x.classList.remove('akte-sectie-knop--sleept', 'akte-sectie-doel'));
      bron = null;
    });
    el.addEventListener('dragover', (e) => {
      if (bron === null) return;
      e.preventDefault();
      host.querySelectorAll('.akte-sectie-doel').forEach(x => x.classList.remove('akte-sectie-doel'));
      el.classList.add('akte-sectie-doel');
    });
    el.addEventListener('drop', (e) => {
      if (bron === null) return;
      e.preventDefault();
      _sectieVerplaats(bron, Number(el.dataset.sectie), secties);
      bron = null;
    });
  });
}

function _sectieVerplaats(van, naar, secties) {
  if (van === naar || van + 1 === naar) return;   // zelfde plek
  const ta = _ta();
  const regels = (ta?.value ?? _tekst).split('\n');
  const [start, eind] = _sectieBereik(regels, secties, van);
  const stuk = regels.slice(start, eind);
  // De doelregel ná het weghalen: alles onder het weggehaalde stuk schuift op.
  const doelRegel = naar >= secties.length ? regels.length : secties[naar].regel;
  const rest = [...regels.slice(0, start), ...regels.slice(eind)];
  const offset = doelRegel > start ? doelRegel - (eind - start) : doelRegel;
  rest.splice(offset, 0, ...stuk);
  const nieuw = rest.join('\n');
  zetAlles(ta, nieuw);
  _herteken();
}

// ── Het vel ──────────────────────────────────────────────────────────────────
// Het tekstvak is doorzichtig en precies zo hoog als de tekst; erachter ligt dezelfde tekst in
// kleur, een div per regel. Allebei in hetzelfde vakje van een grid, dus ze groeien samen en er
// hoeft niets gelijk te schuiven. Die laag weet ook waar elke regel staat, ook als hij omloopt.
const _laag = () => document.getElementById('akte-schrijf-laag');
const _rol  = () => document.getElementById('akte-schrijf-rol');

function _tekenLaag() {
  const laag = _laag(), ta = _ta();
  if (!laag || !ta) return;
  const nieuw = kleurRegels(ta.value, _ctx()).map(r => {
    const b = r.soort && REGIE_BLOKKEN[r.soort];
    return `<div${r.cls ? ` class="${r.cls}"` : ''}>${r.soort ? `<b class="at-kant" title="${esc(b?.label || r.soort)}">${icon(b?.icon || 'hexagon')}</b>` : ''}${r.html || '\u200b'}</div>`;
  });
  // Alleen de regels vervangen die anders zijn: bij een aanslag is dat er één van de vierhonderd.
  let v = 0; const kort = Math.min(_regels.length, nieuw.length);
  while (v < kort && _regels[v] === nieuw[v]) v++;
  let a = 0;
  while (a < kort - v && _regels[_regels.length - 1 - a] === nieuw[nieuw.length - 1 - a]) a++;
  if (laag.children.length !== _regels.length) laag.innerHTML = nieuw.join('');
  else {
    for (let i = _regels.length - a - 1; i >= v; i--) laag.children[i].remove();
    const stuk = nieuw.slice(v, nieuw.length - a).join('');
    if (stuk) { const na = laag.children[v]; na ? na.insertAdjacentHTML('beforebegin', stuk) : laag.insertAdjacentHTML('beforeend', stuk); }
  }
  _regels = nieuw;
  _pastLaag();
}

// Breekt een browser zijn regels anders af dan de laag erachter, dan staan je cursor en je tekst
// niet meer gelijk. Dan liever gewone inkt: `is-kaal` maakt het tekstvak zelf leesbaar.
let _pastRaf = 0;
function _pastLaag() {
  // Meten kost een opmaakronde, dus hooguit één keer per beeld.
  cancelAnimationFrame(_pastRaf); _pastRaf = requestAnimationFrame(_meetLaag);
}
function _meetLaag() {
  const ta = _ta(), laag = _laag();
  if (!ta || !laag || !laag.offsetHeight) return;
  ta.closest('.at-vel')?.classList.toggle('is-kaal', ta.scrollHeight > laag.offsetHeight + 8);
}

const _regelTops = () => [...(_laag()?.children || [])].map(el => el.offsetTop);

// Waar staat dit teken op het scherm? Voor de lijst die onder je cursor opengaat.
function _tekenVak(pos) {
  const ta = _ta(), laag = _laag();
  if (!ta || !laag) return null;
  const voor = ta.value.slice(0, pos), regel = voor.split('\n').length - 1;
  const el = laag.children[regel];
  if (!el) return null;
  let rest = voor.length - (voor.lastIndexOf('\n') + 1);
  const loop = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = loop.nextNode(); n; n = loop.nextNode()) {
    if (rest <= n.length) {
      const r = document.createRange(); r.setStart(n, rest); r.collapse(true);
      const b = r.getClientRects()[0];
      if (b) return { left: b.left, top: b.top, bottom: b.bottom };
      break;
    }
    rest -= n.length;
  }
  const b = el.getBoundingClientRect(), rh = parseFloat(getComputedStyle(el).lineHeight) || 24;
  return { left: b.left, top: b.top, bottom: b.top + rh };
}

// De cursor in beeld houden. Een vak dat zelf niet schuift doet dat niet altijd uit zichzelf.
function _naarCursor() {
  const rol = _rol(), v = _tekenVak(_ta()?.selectionStart ?? 0);
  if (!rol || !v) return;
  const b = rol.getBoundingClientRect(), lucht = 48;
  if (v.bottom > b.bottom - lucht) rol.scrollTop += v.bottom - b.bottom + lucht;
  else if (v.top < b.top + 12) rol.scrollTop -= b.top + 12 - v.top;
}

function _herteken() {
  if (!_ta()) return;
  _tekenLaag();
  _tekenSecties();
  if (_split) _tekenVoorbeeld();
}

// De bronregel die bovenaan in beeld staat, en hoe ver je er doorheen bent.
function _regelBovenaan() {
  const rol = _rol();
  const tops = _regelTops();
  if (!rol || !tops.length) return null;
  const y = rol.scrollTop - (_laag().parentElement?.offsetTop || 0);
  let i = 0;
  while (i + 1 < tops.length && tops[i + 1] <= y) i++;
  const volgende = tops[i + 1] ?? (tops[i] + 20);
  const deel = volgende > tops[i] ? (y - tops[i]) / (volgende - tops[i]) : 0;
  return { regel: i, deel: Math.max(0, Math.min(1, deel)) };
}

// Het voorbeeld op dezelfde plek zetten. We zoeken het laatste stuk dat op of
// voor die bronregel begint, en schuiven evenredig door naar het volgende —
// anders springt het bij elke alinea.
function _syncVoorbeeld() {
  if (!_split) return;
  const host = document.getElementById('akte-schrijf-voorbeeld');
  const pos = _regelBovenaan();
  if (!host || !pos) return;
  const stukken = [...host.querySelectorAll('[data-akteregel]')]
    .map(el => ({ el, regel: +el.dataset.akteregel }))
    .filter(x => Number.isFinite(x.regel));
  if (!stukken.length) return;
  let i = 0;
  while (i + 1 < stukken.length && stukken[i + 1].regel <= pos.regel) i++;
  const hier = stukken[i], na = stukken[i + 1];
  const tops = _regelTops();
  // `offsetTop` telt vanaf de bovenkant van de inhoud, dus inclusief de marge
  // van de kolom; die eraf, anders schuift het eerste stuk er half uit.
  const marge = parseFloat(getComputedStyle(host).paddingTop) || 0;
  // Bovenaan is bovenaan: een kop draagt zijn eigen witruimte mee en zou het
  // perkament anders twintig pixels te laag zetten.
  if ((_rol()?.scrollTop || 0) <= 0) { host.scrollTop = 0; return; }
  let y = hier.el.offsetTop - marge - (parseFloat(getComputedStyle(hier.el).marginTop) || 0);
  if (na) {
    // Hoe ver de bovenste regel tussen dit stuk en het volgende ligt, in
    // dezelfde verhouding op het voorbeeld toegepast.
    const vanY = tops[hier.regel] ?? 0, totY = tops[na.regel] ?? vanY;
    const nu = (tops[pos.regel] ?? vanY) + pos.deel * ((tops[pos.regel + 1] ?? tops[pos.regel] ?? vanY) - (tops[pos.regel] ?? vanY));
    const f = totY > vanY ? Math.max(0, Math.min(1, (nu - vanY) / (totY - vanY))) : 0;
    y += f * (na.el.offsetTop - hier.el.offsetTop);
  }
  host.scrollTop = Math.max(0, y);
}

// Waar de cursor staat krijgt een randje in het voorbeeld. Scrollen laat zien
// waar je bent; dit laat zien welke alinea je onder handen hebt.
function _merkCursor() {
  if (!_split) return;
  const ta = _ta();
  const host = document.getElementById('akte-schrijf-voorbeeld');
  if (!ta || !host) return;
  const regel = ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
  let gekozen = null;
  for (const el of host.querySelectorAll('[data-akteregel]')) {
    if (+el.dataset.akteregel <= regel) gekozen = el; else break;
  }
  host.querySelectorAll('.is-hier').forEach(el => el.classList.remove('is-hier'));
  gekozen?.classList.add('is-hier');
}

function _tekenVoorbeeld() {
  const host = document.getElementById('akte-schrijf-voorbeeld');
  if (!host) return;
  // Zonder de knoppen die echt iets onthullen: die zitten in de lade tijdens het spelen.
  host.innerHTML = regieNaarHtml(_ta()?.value ?? _tekst) || '<p class="dm-hint">Nog niets geschreven.</p>';
  _merkCursor();
  _syncVoorbeeld();
}

// ── Invoegen met een `/` ─────────────────────────────────────────────────────
// Typ een schuine streep en ga door: `/gev hof`. De knop en de sneltoetsen doen niets anders dan
// die streep voor je neerzetten, dus er is één lijst en één manier waarop iets in de tekst komt.
const _INVOEG_OP_TOETS = Object.fromEntries(SOORTEN.map(s => [s.toets.toLowerCase(), s.id]));
const _MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
// Op een Mac typ je met deze Alt-toetsen een é, ë, î, ñ en ç. Daar blijven we vanaf.
const _MAC_LETTER = new Set(['e', 'u', 'i', 'n', 'c']);
const _toetsTekst = (t) => !t || (_MAC && _MAC_LETTER.has(t.toLowerCase())) ? '' : _MAC ? `⌥${t}` : `Alt+${t}`;

// Welke letter hoort bij deze aanslag? Op een Mac geeft Alt+S een ß; dan telt de toets zelf.
export function altLetter(e, mac = _MAC) {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.key === 'Dead') return '';
  const k = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : (/^Key([A-Z])$/.exec(e.code || '')?.[1] || '').toLowerCase();
  return mac && _MAC_LETTER.has(k) ? '' : k;
}

const _tellen = {
  sleutel: 'akteInvoeg',
  lees() { try { return JSON.parse(localStorage.getItem(this.sleutel)) || {}; } catch { return {}; } },
  erbij(id) { try { const t = this.lees(); t[id] = (t[id] || 0) + 1; localStorage.setItem(this.sleutel, JSON.stringify(t)); } catch { /* privémodus */ } },
};

function _slashKijk() {
  const ta = _ta();
  if (!ta || ta.selectionStart !== ta.selectionEnd) return _slashDicht();
  const b = slashBij(ta.value, ta.selectionStart);
  if (!b) return _slashDicht();
  // Escape sluit hem voor déze streep; typ je door, dan blijft hij weg.
  if (_slash?.weg === b.van) return;
  const rijen = slashRijen(b.q, { bronnen: _bron, telling: _tellen.lees() });
  if (!rijen.length) return _slashDicht();
  const zelfde = _slash?.van === b.van && _slash.q === b.q;
  _slash = { van: b.van, q: b.q, rijen, plek: zelfde ? Math.min(_slash.plek, rijen.length - 1) : 0, knop: _slash?.van === b.van && _slash.knop };
  _slashTeken();
}

function _slashDicht(weg = null) {
  document.getElementById('at-slash')?.remove();
  _slash = weg === null ? null : { weg };
}

function _slashTeken() {
  let el = document.getElementById('at-slash');
  if (!el) {
    el = document.createElement('div');
    el.id = 'at-slash'; el.className = 'at-slash';
    // `mousedown` pakt anders de cursor uit het tekstvak, en op een telefoon klapt het toetsenbord dicht.
    el.addEventListener('mousedown', e => e.preventDefault());
    el.addEventListener('click', e => { const r = e.target.closest('[data-rij]'); if (r) _slashKies(+r.dataset.rij); });
    document.getElementById('akte-schrijf-overlay').appendChild(el);
  }
  let groep = '';
  el.innerHTML = _slash.rijen.map((r, i) => {
    const kop = r.groep && r.groep !== groep ? `<div class="at-slash-groep">${esc(groep = r.groep)}</div>` : '';
    const t = _toetsTekst(r.toets);
    return `${kop}<button type="button" class="at-slash-rij${i === _slash.plek ? ' is-aan' : ''}" data-rij="${i}"${r.hint ? ` title="${esc(r.hint)}"` : ''}>
      ${icon(r.icoon)}<span>${esc(r.naam)}</span>${r.bij ? `<em>${esc(r.bij)}</em>` : t ? `<kbd>${t}</kbd>` : ''}</button>`;
  }).join('');
  _slashPlek();
  el.querySelector('.is-aan')?.scrollIntoView({ block: 'nearest' });
}

// Onder de cursor, of erboven als daar geen ruimte is.
function _slashPlek() {
  const el = document.getElementById('at-slash'), v = _slash?.rijen && _tekenVak(_slash.van);
  if (!el || !v) return;
  const ov = document.getElementById('akte-schrijf-overlay').getBoundingClientRect();
  const balk = document.querySelector('.at-balk')?.getBoundingClientRect();
  const onder = (balk && balk.top > ov.top + ov.height / 2 ? balk.top : ov.bottom) - 8;
  const b = Math.min(320, ov.width - 16);
  const naarOnder = onder - v.bottom >= Math.min(el.scrollHeight, 220) || onder - v.bottom > v.top - ov.top;
  const hoog = Math.max(120, Math.min(340, naarOnder ? onder - v.bottom - 6 : v.top - ov.top - 14));
  el.style.width = `${b}px`;
  el.style.maxHeight = `${hoog}px`;
  el.style.left = `${Math.max(8, Math.min(v.left - ov.left - 12, ov.width - b - 8))}px`;
  el.style.top = `${naarOnder ? v.bottom - ov.top + 6 : v.top - ov.top - 6 - Math.min(hoog, el.scrollHeight)}px`;
}

function _slashKies(i) {
  const r = _slash?.rijen?.[i], ta = _ta();
  if (!r || !ta) return;
  const van = _slash.van, tot = ta.selectionStart;
  if (r.id) {
    const s = SOORTEN.find(x => x.id === r.id);
    // Kies je een soort waar iets bij hoort, dan typ je verder in dezelfde regel.
    if (s.bron) { zet(ta, van, tot, `/${s.label.toLowerCase().split(' ')[0]} `); return; }
    _slashDicht(); _tellen.erbij(r.id);
    return window.akteSchrijven._plaats(r.id, van, tot);
  }
  _slashDicht(); _tellen.erbij(r.soort);
  window.akteSchrijven._plaats(r.soort, van, tot, r);
}

// Een `/` neerzetten voor wie op de knop drukt of een sneltoets gebruikt.
function _slashOpen(woord = '') {
  const ta = _ta();
  if (!ta) return;
  _slashDicht();
  const p = ta.selectionEnd, spatie = p && !/\s/.test(ta.value[p - 1]) ? ' ' : '';
  zet(ta, p, p, `${spatie}/${woord}`);
  if (_slash) { _slash.knop = true; }
  _naarCursor(); _slashPlek();
}

function _invoegBalk() {
  const los = (id, kort) => { const s = SOORTEN.find(x => x.id === id), t = _toetsTekst(s.toets);
    return `<button class="akte-invoeg-btn" title="${esc(s.hint)}${t ? ` (${t})` : ''}" onclick="window.akteSchrijven.invoegen('${id}')">${icon(s.icon)} ${esc(kort || s.label)}</button>`; };
  // `mousedown` tegenhouden: op een telefoon blijft het toetsenbord dan openstaan.
  return `
    <div class="akte-invoeg-balk at-balk" onmousedown="event.target.closest('button')&&event.preventDefault()">
      <button class="akte-invoeg-btn akte-invoeg-hoofd" onclick="window.akteSchrijven.slash()" title="Of typ een schuine streep in de tekst">${icon('plus')} Invoegen <kbd>/</kbd></button>
      ${los('kop')}${los('kaartje')}${los('beeld')}
      <span class="akte-invoeg-sep"></span>
      <button class="akte-invoeg-btn at-stap" title="Ongedaan maken (${_MAC ? '⌘Z' : 'Ctrl+Z'})" onclick="window.akteSchrijven.stap('undo')">${icon('undo-2')}</button>
      <button class="akte-invoeg-btn at-stap" title="Opnieuw doen" onclick="window.akteSchrijven.stap('redo')">${icon('redo-2')}</button>
      <span class="akte-invoeg-sep"></span>
      ${window._fmtToolbarHtml?.('akte-schrijf-ta') ?? ''}
    </div>`;
}

// ── Het scherm ───────────────────────────────────────────────────────────────
// Wordt één keer getekend, bij het openen. Van stand wisselen zet alleen een klasse om: een nieuw
// tekstvak zou zijn ongedaan-maken kwijt zijn.
function _teken() {
  const el = document.getElementById('akte-schrijf-overlay');
  if (!el) return;
  el.innerHTML = `
    <div class="akte-schrijf-kop at-hoofd">
      <button class="dm-btn dm-btn-ghost dm-btn-sm at-knop" title="Secties tonen of verbergen" aria-label="Secties"
        onclick="window.akteSchrijven.secties()">${icon('list-tree')}<span class="akte-badge" data-at-open hidden></span></button>
      <span class="akte-schrijf-titel">${esc(_titel || 'Akte schrijven')}</span>
      <span class="akte-schrijf-status" id="akte-schrijf-status" aria-live="polite">bewaard</span>
      <div class="akte-schrijf-kop-acties">
        <div class="at-standen" role="group" aria-label="Weergave">
          <button type="button" data-stand="schrijven" onclick="window.akteSchrijven.stand('schrijven')">Schrijven</button>
          <button type="button" data-stand="naast" onclick="window.akteSchrijven.stand('naast')"><span class="at-breed">Naast elkaar</span><span class="at-smal">Lezen</span></button>
          <button type="button" data-stand="blad" aria-label="Instellingen" title="Titel, dag, banner, samenvatting, documenten, monsters en wat er bereikbaar is" onclick="window.akteSchrijven.stand('blad')"><span class="at-breed">Instellingen</span><span class="at-smal">${icon('settings')}</span></button>
        </div>
        ${window._helpBtn?.('akte_schrijven') ?? ''}
        <div class="akte-bestand-wrap">
          <button class="dm-btn dm-btn-ghost dm-btn-sm at-knop" title="Bestand en afdrukken" aria-label="Meer"
            onclick="window.akteSchrijven.bestandMenu(event)">⋯</button>
          <div class="akte-bestand-menu hidden" id="akte-bestand-menu">
            <label class="akte-invoeg-item">
              ${icon('folder-open')} <span>Importeren…</span>
              <input type="file" accept=".md,text/markdown,text/plain" style="display:none"
                onchange="window.akteSchrijven.inlezen(this.files[0], this)">
            </label>
            <button class="akte-invoeg-item" onclick="window.akteSchrijven.exporteer()">
              ${icon('download')} <span>Exporteren</span></button>
            <button class="akte-invoeg-item" onclick="window.akteSchrijven.bestandMenu();window.dmPanel.sheetsPrint()">
              ${icon('scroll-text')} <span>Character sheets</span></button>
          </div>
        </div>
        <button class="dm-btn dm-btn-ghost dm-btn-sm at-knop" title="Sluiten" aria-label="Sluiten" onclick="window.akteSchrijven.sluit()">${icon('x')}</button>
      </div>
    </div>
    <div class="at-botsing" id="akte-botsing" hidden></div>
    <div class="akte-schrijf-body">
      <div class="at-sluier" onclick="window.akteSchrijven.secties(false)"></div>
      <aside class="akte-schrijf-secties at-draad">
        <div class="at-zoek">${icon('search')}<input type="search" id="at-zoek" aria-label="Zoeken in deze akte" placeholder="Zoeken in deze akte"
          oninput="window.akteSchrijven.zoek(this.value)" onkeydown="window.akteSchrijven.zoekToets(event)"></div>
        <div id="at-treffers" class="at-treffers" hidden></div>
        <div id="akte-schrijf-secties"></div>
        <button class="at-open-knop" onclick="window.akteSchrijven.namen()">${icon('users')} Namen en open eindjes <span class="akte-badge" data-at-open hidden></span></button>
      </aside>
      <div class="akte-schrijf-hoofd">
        ${_invoegBalk()}
        <div class="akte-schrijf-panelen">
          <div class="at-rol" id="akte-schrijf-rol">
            <div class="at-vel">
              <div class="at-laag" id="akte-schrijf-laag" aria-hidden="true"></div>
              <textarea class="akte-schrijf-ta" id="akte-schrijf-ta" spellcheck="true" aria-label="De tekst van deze akte"
                placeholder="Begin te schrijven, of typ / om iets in te voegen.">${esc(_tekst)}</textarea>
            </div>
          </div>
          <div class="akte-schrijf-voorbeeld" id="akte-schrijf-voorbeeld"></div>
          <div class="at-blad" id="akte-blad" tabindex="-1" aria-label="Instellingen van deze akte"></div>
        </div>
      </div>
    </div>`;
  _regels = [];
  const ta = _ta(), rol = _rol(), hoor = { signal: _uit.signal };
  // De suggesties bij `[[` hangen anders onder het tekstvak, en dat is nu zo hoog als het hoofdstuk.
  ta._cursorVak = () => _tekenVak(ta.selectionStart);
  ta.addEventListener('input', () => {
    _bewaarder?.tik();
    _tekenLaag();
    // De rode draad mag een tel achterlopen: die hoeft niet bij elke letter opnieuw.
    clearTimeout(_draadTimer); _draadTimer = setTimeout(_tekenSecties, 180);
    _slashKijk();
    if (_split) { clearTimeout(_splitTimer); _splitTimer = setTimeout(_tekenVoorbeeld, 400); }
  });
  ta.addEventListener('keydown', _toets);
  rol.addEventListener('scroll', () => { _syncVoorbeeld(); _slashPlek(); });
  // Naast de tekst klikken op het vel hoort de cursor ook te zetten.
  rol.addEventListener('mousedown', e => { if (e.target === rol) { e.preventDefault(); ta.focus(); } });
  document.addEventListener('selectionchange', () => {
    if (document.activeElement !== ta) return;
    _merkCursor(); _merkSectie();
    if (_slash && !slashBij(ta.value, ta.selectionStart)) _slashDicht();
  }, hoor);
  document.addEventListener('mousedown', e => { if (_slash?.rijen && !e.target.closest('#at-slash, .at-balk')) _slashDicht(_slash.van); }, hoor);
  // Ctrl+F zoekt in de akte: de browser zou elke zin twee keer vinden.
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || String(e.key).toLowerCase() !== 'f' || document.querySelector('.modal-overlay.active')) return;
    e.preventDefault(); window.akteSchrijven.secties(true);
    const z = document.getElementById('at-zoek'); z?.focus(); z?.select();
  }, hoor);
  window.addEventListener('resize', () => { _pastLaag(); _syncVoorbeeld(); _slashPlek(); }, hoor);
  window.addEventListener('online', () => { _bewaarder?.nu(); bladBewaar(); }, hoor);
  window.addEventListener('pagehide', () => { _bewaarder?.nu(); bladBewaar(); }, hoor);
  document.addEventListener('visibilitychange', () => document.hidden ? (_bewaarder?.nu(), bladBewaar()) : _kijkOfErIetsNieuwsIs(), hoor);
  window.addEventListener('focus', _kijkOfErIetsNieuwsIs, hoor);
  _toetsenbord(el, hoor);
  document.fonts?.ready?.then(_pastLaag);
  const vb = document.getElementById('akte-schrijf-voorbeeld');
  vb.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input, select, textarea, audio')) return;
    const x = e.target.closest('[data-akteregel]');
    if (x) window.akteSchrijven.naarSectie(+x.dataset.akteregel);
  });
  _zetStand();
  _herteken();
}

function _zetStand() {
  const el = document.getElementById('akte-schrijf-overlay');
  const hoofd = el?.querySelector('.akte-schrijf-hoofd');
  hoofd?.classList.toggle('akte-schrijf-hoofd--split', _split);
  hoofd?.classList.toggle('akte-schrijf-hoofd--blad', _blad);
  const nu = _blad ? 'blad' : _split ? 'naast' : 'schrijven';
  el?.querySelectorAll('[data-stand]').forEach(b => {
    const aan = b.dataset.stand === nu;
    b.classList.toggle('is-aan', aan); b.setAttribute('aria-pressed', aan);
  });
}

// Op een iPad en telefoon schuift het toetsenbord over de pagina heen zonder dat die kleiner wordt.
// `visualViewport` zegt wat je nog ziet; het scherm wordt precies zo hoog, dus de balk blijft erboven.
function _toetsenbord(el, hoor) {
  const vv = window.visualViewport;
  if (!vv) return;
  const pas = () => {
    const open = window.innerHeight - vv.height > 80 && vv.scale < 1.05;
    el.style.height = open ? `${vv.height}px` : '';
    el.style.top = open ? `${vv.offsetTop}px` : '';
    el.style.bottom = open ? 'auto' : '';
    el.classList.toggle('is-typen', open);
    if (open) _naarCursor();
  };
  vv.addEventListener('resize', pas, hoor);
  vv.addEventListener('scroll', pas, hoor);
}

// Kom je terug op dit scherm, dan kan er op een ander zijn doorgeschreven.
async function _kijkOfErIetsNieuwsIs() {
  const ch = _ch;
  if (!ch || !_bewaarder?.schoon) return;
  try {
    const r = await api.akteRegie(ch);
    if (ch === _ch && _bewaarder?.ververs(r.tekst || '', r.versie)) window._showToast?.('Bijgewerkt met wat er op je andere scherm veranderde.');
  } catch { /* geen verbinding: dan blijft staan wat er staat */ }
}

function _toets(e) {
  const ta = _ta();
  // De suggesties bij `[[` hebben hun eigen toetsen.
  if (document.getElementById('wikilink-ac') && ['Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'Escape'].includes(e.key)) return;
  if (_slash?.rijen) {
    const n = _slash.rijen.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); _slash.plek = (_slash.plek + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; return _slashTeken(); }
    if ((e.key === 'Enter' || e.key === 'Tab') && !e.isComposing) { e.preventDefault(); return _slashKies(_slash.plek); }
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      const { van, knop } = _slash;
      _slashDicht(van);
      // Van de knop: dan was die streep niet van jou, dus hij gaat weer weg.
      if (knop) zet(ta, van, ta.selectionStart, '');
      return;
    }
  }
  window._fmtKey?.(e, 'akte-schrijf-ta');
  const letter = altLetter(e);
  if (_INVOEG_OP_TOETS[letter]) { e.preventDefault(); window.akteSchrijven.invoegen(_INVOEG_OP_TOETS[letter]); return; }
  // Het vak is zo hoog als de tekst, dus bladeren doet het vel.
  if ((e.key === 'PageDown' || e.key === 'PageUp') && !e.shiftKey && !e.ctrlKey) {
    e.preventDefault();
    const rol = _rol(), stap = rol.clientHeight * .9 * (e.key === 'PageDown' ? 1 : -1), tops = _regelTops();
    const regel = ta.value.slice(0, ta.selectionStart).split('\n').length - 1, doel = (tops[regel] || 0) + stap;
    let i = 0; while (i + 1 < tops.length && tops[i + 1] <= doel) i++;
    const pos = ta.value.split('\n').slice(0, i).join('\n').length + (i ? 1 : 0);
    ta.setSelectionRange(pos, pos); rol.scrollTop += stap;
    return;
  }
  // Enter in een opsomming zet vanzelf het volgende streepje; op een lege
  // regel sluit hij de lijst af. Zo hoef je het teken maar één keer te typen.
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  const voor = ta.value.slice(0, ta.selectionStart);
  const begin = voor.lastIndexOf('\n') + 1;
  const m = voor.slice(begin).match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
  if (!m) return;
  e.preventDefault();
  // Een genummerde lijst telt door; een opsomming herhaalt zijn teken.
  const nr = /^\d/.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
  if (!m[3].trim()) zet(ta, begin, ta.selectionEnd, '\n');
  else zet(ta, ta.selectionStart, ta.selectionEnd, `\n${m[1]}${nr} `);
  _naarCursor();
}

// De status die de server bij deze missie meestuurt, voor deze party.
function _questStatus(q) { return String(q?.status || 'verborgen'); }

// Een blok verwijst met een **naam**, want dat is wat je schrijft. Namen zijn
// niet uniek en niet exact; vandaar dezelfde losse vergelijking als elders:
// gelijk, anders "begint met", anders "bevat".
function _vindOpNaam(lijst, naam) {
  const n = String(naam || '').trim().toLowerCase();
  if (!n) return null;
  const naamVan = (x) => String(x.name || x.naam || x.title || '').toLowerCase();
  // Je schrijft "vier twig blights", de bibliotheek kent "Twig Blight". Dus
  // ook zonder meervoud-s en zonder -en proberen; een zin buigt nu eenmaal.
  const vormen = [n, n.replace(/s$/, ''), n.replace(/en$/, '')].filter((v, i, a) => v && a.indexOf(v) === i);
  for (const v of vormen) {
    const treffer = (lijst || []).find(x => naamVan(x) === v)
                 || (lijst || []).find(x => naamVan(x).startsWith(v))
                 || (lijst || []).find(x => naamVan(x).includes(v));
    if (treffer) return treffer;
  }
  return null;
}

// Iets te melden onder het blok. Twee smaken: een naam die niet klopt (daar
// hóórt de tip bij) en een gewone fout (daar is die tip misleidend — Spotify is
// niet gekoppeld, dat los je niet op door de naam te veranderen).
function _melding(btn, tekst) {
  const vak = btn.closest('.regie-blok')?.querySelector('.regie-blok-uitslag');
  if (vak) { vak.hidden = false; vak.innerHTML = `${icon('x')} ${esc(tekst)}`; }
}

function _geenTreffer(btn, tekst) {
  _melding(btn, `${tekst} — controleer de naam in het blok.`);
}

// De worp zelf staat in tafels.js — één implementatie voor de Tafels-tab, dit
// regieblok en de knop op een voorwerp.
function _rolTabel(tabel) {
  return window.tafels.alsTekst(window.tafels.rol(tabel));
}

// Eén regel in de tekst vervangen (of het hele blok weghalen). Wat er niet
// gevonden wordt, blijft onaangeroerd — nooit gokken in andermans hoofdstuk.
function _blokRegelVervang(soort, kop, nieuweRegel, regel = null) {
  const ta = _ta();
  const tekst = ta?.value ?? _tekst;
  const regels = tekst.split('\n');
  const zoek = `> [!${soort}]${kop ? ' ' + kop : ''}`;
  // Het regelnummer komt uit het blok zelf en is het enige wat twee gelijke
  // blokken uit elkaar houdt. Klopt het niet meer (de tekst is intussen
  // veranderd), dan alsnog zoeken op wat er staat.
  const opRegel = Number.isInteger(regel) && String(regels[regel] || '').trim() === zoek.trim();
  const i = opRegel ? regel : regels.findIndex(r => r.trim() === zoek.trim());
  if (i < 0) { alert('Dit blok staat niet meer zo in de tekst — hij is intussen aangepast.'); return; }
  if (nieuweRegel === null) {
    // Het blok is de kopregel plus alles wat er met `>` onder hangt.
    let eind = i + 1;
    while (eind < regels.length && /^\s*>/.test(regels[eind]) && !/^\s*>\s*\[!/.test(regels[eind])) eind++;
    regels.splice(i, eind - i);
  } else {
    regels[i] = nieuweRegel;
  }
  const nieuw = regels.join('\n');
  _tekst = nieuw;
  if (ta) { zetAlles(ta, nieuw); _herteken(); }
  else {
    // In de lade is er geen tekstvak: meteen bewaren en de lade opnieuw laten
    // laden, zodat je ziet wat je veranderd hebt.
    // Met de versie erbij: schreef er intussen een ander scherm, dan halen we die eerst op.
    _stuurTekst(_ch, nieuw, _akteVersie).catch(e => alert(e.status === 409
      ? 'Deze akte is intussen op een ander scherm veranderd. De lade haalt die tekst nu op; pas het blok daarna opnieuw aan.'
      : 'Opslaan mislukt: ' + e.message)).then(() => window._ladeHerlaad?.());
  }
}

// ── Publieke API ─────────────────────────────────────────────────────────────
window.akteSchrijven = {
  _rijen: [], _opPick: null,
  _filter(q) {
    const zoek = (q || '').toLowerCase();
    document.querySelectorAll('#akte-kies-lijst .pb-entity-item').forEach(b =>
      b.classList.toggle('hidden', !b.dataset.name.includes(zoek)));
  },
  _pick(i) {
    const rij = this._rijen[i];
    window.app.closeModal();
    if (rij) this._opPick?.(rij);
  },

  naarSectie(regel, lengte = 0, kolom = 0) {
    const ta = _ta(), rol = _rol();
    if (!ta) return;
    const pos = ta.value.split('\n').slice(0, regel).join('\n').length + (regel ? 1 : 0) + kolom;
    this.secties(false);
    // Op een smal scherm staat het perkament vóór de tekst; dan spring je daar naartoe.
    if (_split && !rol.offsetHeight) {
      let doel = null;
      document.querySelectorAll('#akte-schrijf-voorbeeld [data-akteregel]').forEach(x => { if (+x.dataset.akteregel <= regel) doel = x; });
      const vb = document.getElementById('akte-schrijf-voorbeeld');
      vb.scrollTop = doel ? doel.offsetTop - 12 : 0;
      return;
    }
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(pos, pos + lengte);
    const vel = _laag().parentElement, el = _laag().children[regel];
    rol.scrollTop = Math.max(0, vel.offsetTop + (el?.offsetTop || 0) - 40);
    _merkCursor(); _merkSectie();
    _syncVoorbeeld();
  },

  // Eén ingang voor de losse knoppen en de sneltoetsen. Wat iets uit de campagne nodig heeft
  // gaat via de `/`-lijst; de rest staat er meteen.
  invoegen(id) {
    const s = SOORTEN.find(x => x.id === id), ta = _ta();
    if (!s || !ta) return;
    // Staat de naam al in je zin, dan hoeven er alleen haken omheen.
    const kies = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim();
    if (id === 'kaartje' && kies && !/[\n[\]]/.test(kies)) return _voegIn(`[[${kies}]]`);
    if (s.bron) return _slashOpen(`${s.label.toLowerCase().split(' ')[0]} `);
    _slashDicht(); _tellen.erbij(id);
    this._plaats(id, ta.selectionStart, ta.selectionEnd);
  },
  slash() { _slash?.rijen ? _slashDicht(_slash.van) : _slashOpen(); },
  stap(welke) { _ta()?.focus(); document.execCommand(welke); _naarCursor(); },

  // Zet neer wat je koos, op de plek van de `/`.
  async _plaats(id, van, tot, keuze = null) {
    const in_ = (tekst, o) => _voegOp(van, tot, tekst, o), kop = keuze?.kop || '';
    if (id === 'kop')      return kop ? in_(`## ${kop}`, { blok: true }) : in_('## ', { marker: true });
    if (id === 'lijst')    return in_('- ', { marker: true });
    if (id === 'lijst-nr') return in_('1. ', { marker: true });
    if (id === 'citaat')   return in_('> ', { marker: true });
    if (id === 'breuk')    return in_('---', { blok: true });
    if (id === 'tabel-md') return in_('| Kop | Kop |\n| --- | --- |\n|  |  |', { blok: true });
    if (id === 'beeld')    { in_(''); return this.afbeelding(); }
    if (id === 'kaartje') {
      in_(`[[${kop}]]`);
      if (keuze?.nieuw) this.maakPlaceholder(kop);
      return;
    }
    // Wat je nog moet invullen staat geselecteerd: typen vervangt het.
    const vul = { voorlezen: ['', 'Wat je voorleest…'], dm: ['', 'Alleen voor jou…'], check: [kop || 'DC 14 Perception', ''],
      muziek: [kop || 'spotify:playlist:… of de naam van een nummer', ''], brief: [kop || 'Onderwerp van de brief', 'Beste avonturiers,\n\n…'] }[id];
    const stuk = vul ? _blokTekst(id, vul[0], vul[1]) : _blokTekst(id, kop);
    in_(stuk, { blok: true });
    if (!vul || kop) return;
    const ta = _ta(), wat = vul[0] || vul[1].split('\n').pop(), p = ta.value.lastIndexOf(wat, ta.selectionStart);
    if (p >= 0) ta.setSelectionRange(p, p + wat.length);
  },

  // Zoeken: de treffers komen in de plaats van de secties, met de zin eromheen.
  zoek(q) {
    const host = document.getElementById('at-treffers'), sec = document.getElementById('akte-schrijf-secties');
    const lijst = zoekIn(_ta()?.value ?? _tekst, q);
    const aan = q.trim().length >= 2;
    this._treffers = lijst; this._trefferNu = -1;
    host.hidden = !aan; sec.hidden = aan;
    if (!aan) return;
    host.innerHTML = lijst.length ? `<p class="at-aantal">${lijst.length}${lijst.length === 60 ? ' of meer' : ''} keer</p>` + lijst.map((t, i) => `
      <button type="button" class="at-treffer" onclick="window.akteSchrijven.naarTreffer(${i})">
        ${t.sectie ? `<small>${esc(t.sectie)}</small>` : ''}<span>${esc(t.voor)}<mark>${esc(t.raak)}</mark>${esc(t.na)}</span></button>`).join('')
      : '<p class="at-aantal">Staat niet in deze akte.</p>';
  },
  zoekToets(e) {
    if (e.key === 'Enter' && this._treffers?.length) {
      e.preventDefault();
      const n = this._treffers.length, ver = document.activeElement;
      this.naarTreffer((this._trefferNu + (e.shiftKey ? n - 1 : 1) + n) % n);
      ver?.focus({ preventScroll: true });
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.value = ''; this.zoek(''); _ta()?.focus({ preventScroll: true }); }
  },
  naarTreffer(i) {
    const t = this._treffers?.[i];
    if (!t) return;
    this._trefferNu = i;
    const ta = _ta(), begin = ta.value.lastIndexOf('\n', t.pos - 1) + 1;
    this.naarSectie(t.regel, t.lengte, t.pos - begin);
    document.querySelectorAll('.at-treffer').forEach((b, n) => { b.classList.toggle('is-aan', n === i); if (n === i) b.scrollIntoView({ block: 'nearest' }); });
  },

  stand(welke) {
    const naast = welke === 'naast', blad = welke === 'blad';
    if (naast === _split && blad === _blad) return;
    if (_blad) bladBewaar();
    _split = naast; _blad = blad; _slashDicht();
    _zetStand();
    if (_split) _tekenVoorbeeld();
    else if (_blad) {
      const vak = document.getElementById('akte-blad');
      vak.focus({ preventScroll: true });
      openBlad(vak, { ch: _ch, tekst: () => _ta()?.value ?? _tekst, isBeeld: (id) => _mediaType(id) === 'afbeelding', meld: _meldBlad });
    } else _ta()?.focus({ preventScroll: true });
    _pastLaag();
  },

  // Breed: de kolom inklappen. Smal: de lade met secties.
  secties(aan) {
    const el = document.getElementById('akte-schrijf-overlay');
    if (!el) return;
    if (window.matchMedia('(max-width: 900px)').matches) el.classList.toggle('is-draad-open', aan ?? !el.classList.contains('is-draad-open'));
    else if (aan !== false) el.classList.toggle('is-draad-dicht', aan === true ? false : undefined);
  },

  botsingKies(wie) {
    const vak = document.getElementById('akte-botsing');
    if (vak) { vak.hidden = true; vak.innerHTML = ''; }
    if (wie === 'hun') window._showToast?.('Overgenomen. Met ongedaan maken krijg je jouw tekst terug.');
    return _bewaarder?.kies(wie);
  },

  bestandMenu(ev) {
    const m = document.getElementById('akte-bestand-menu');
    if (!m) return;
    m.classList.toggle('hidden');
    if (m.classList.contains('hidden')) return;
    ev?.stopPropagation();
    setTimeout(() => {
      const sluit = (e) => {
        if (!m.contains(e.target)) { m.classList.add('hidden'); document.removeEventListener('click', sluit); }
      };
      document.addEventListener('click', sluit);
    }, 0);
  },

  afbeelding() {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      type: 'afbeelding',
      onSelect: (fileId) => {
        // Meteen vragen: een bijschrift dat je later moet toevoegen voeg je
        // nooit toe, en juist dát onderschrift krijgt de speler te zien in het
        // logboek en bij het onthullen.
        const bij = (prompt('Bijschrift bij dit beeld? (leeg laten mag)') || '').trim();
        _voegIn(`![[${fileId}${bij ? '|' + bij.replace(/[\]|]/g, '') : ''}]]`, { blok: true });
      },
    });
  },

  // Een beeld-slot vullen: kies een bestand en elke verwijzing met die naam
  // wordt vervangen. Zo is één keer kiezen genoeg, ook als hetzelfde plaatje
  // twee keer in het hoofdstuk staat.
  koppelBeeld(naam) {
    if (!window.mediaPicker?.open) { alert('Mediabibliotheek niet beschikbaar'); return; }
    window.mediaPicker.open({
      // Een .mp3 uit een Obsidian-vault hoort bij de geluiden, niet bij de
      // afbeeldingen; de kiezer filtert op soort.
      type: _AUDIO.test(naam) ? 'audio' : 'afbeelding',
      suggestedName: naam.replace(/\.[a-z0-9]+$/i, '').slice(0, 60),
      onSelect: (fileId) => {
        const huidig = _ta()?.value ?? _tekst;
        const zoek = `![[${naam}]]`;
        const nieuw = huidig.split(zoek).join(`![[${fileId}]]`);
        zetAlles(_ta(), nieuw);
        _herteken();
      },
    });
  },

  // Wat is er nog niet af, en wie komt erin voor? Een gemaakt kaartje verdwijnt meteen uit de lijst.
  async namen() {
    const open = _openAlles();
    this.secties(false);
    await _bewaarder?.nu();
    let namen = [];
    try { namen = (await api.akteNamen(_ch)).namen || []; } catch { /* dan alleen de open eindjes */ }
    const rij = (ico, tekst, bij, knop) => `<div class="pb-entity-item" style="cursor:default">
      <span class="pb-entity-icon">${icon(ico)}</span>
      <span class="pb-entity-name">${esc(tekst)}${bij ? ` <span class="dm-hint">· ${esc(bij)}</span>` : ''}</span>${knop}</div>`;
    const maak = (naam) => `<select class="dm-input dm-input-sm" aria-label="Kaartje maken voor ${esc(naam)}" onchange="window.akteSchrijven.maakKaartje('${escArg(naam)}', this.value)">
      <option value="">Kaartje maken…</option>${Object.entries(_SOORT_NAAM).map(([k, l]) => `<option value="${k}">${l[0].toUpperCase()}${l.slice(1)}</option>`).join('')}</select>`;
    const knop = (label, doe) => `<button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="${doe}">${label}</button>`;
    const kent = namen.filter(n => n.kaartje);
    window.app.openModal('Namen en open eindjes', '', `
      <div class="dm-feature-section" style="margin:0">
        <div class="dm-section-label">Nog niet af (${open.length})</div>
        <div class="pb-entity-list">
          ${open.map(o => o.soort === 'naam' ? rij('user', o.wat, 'nog geen kaartje', maak(o.wat))
            : o.soort === 'bestand' ? rij('image', o.wat.split('|')[0], 'nog geen bestand', knop('Bestand kiezen', `window.app.closeModal();window.akteSchrijven.koppelBeeld('${escArg(o.wat)}')`))
            : rij(REGIE_BLOKKEN[o.blok]?.icon || 'hexagon', o.wat || REGIE_BLOKKEN[o.blok]?.label || o.blok, o.wat ? 'niet gevonden' : 'nog niets gekozen',
                knop('Bijstellen', `window.akteSchrijven.blokBewerk('${escArg(o.blok)}','${escArg(o.wat)}',${o.regel})`))).join('')
            || '<p class="dm-hint">Alles in deze akte wijst ergens naar.</p>'}
        </div>
      </div>
      <div class="dm-feature-section">
        <div class="dm-section-label">Komt erin voor (${kent.length})</div>
        <div class="pb-entity-list">
          ${kent.map(n => rij(_SOORT_ICOON[n.entityType] || 'user', n.naam, n.concept ? 'kaartje is nog leeg' : n.nieuw ? 'nieuw in deze akte' : 'komt terug',
            knop('Openen', `window._openDetail('${escArg(n.entityType)}','${escArg(n.entityId)}')`))).join('') || '<p class="dm-hint">Nog niemand.</p>'}
        </div>
      </div>`);
  },

  async maakKaartje(naam, type) {
    if (!type) return;
    try {
      await api.createEntity(type, { name: naam, data: { concept: 'true' } });
      _kaartjeErbij(naam, type);
      this.namen();
    } catch (e) { alert('Aanmaken mislukt: ' + e.message); }
  },

  // ── Spelen: wat de knoppen doen ──────────────────────────────────────────
  // Allemaal dezelfde aanroepen als de regie-balk; alleen de plek verschilt.
  // Een tik op de schouder. Bewust géén onthulling: de zichtbaarheid verandert
  // niet, er komt geen regel in het logboek en geen cinematic. Na een klik
  // blijft de knop even als vinkje staan — anders weet je niet of het aankwam.
  async herinner(type, id, btn) {
    if (btn) { btn.disabled = true; btn.innerHTML = icon('check'); }
    try {
      await api.post(`/entities/${type}/${id}/herinner`, {});
      window._showToast?.('Herinnering verstuurd.');
    } catch (e) {
      if (btn) { btn.disabled = false; btn.innerHTML = icon('bell-ring'); }
      alert('Kon de herinnering niet versturen: ' + (e.message || '?'));
      return;
    }
    setTimeout(() => { if (btn?.isConnected) { btn.disabled = false; btn.innerHTML = icon('bell-ring'); } }, 4000);
  },

  async onthul(type, id, mode, btn) {
    try {
      await api.toggleVisibility(type, id, mode);
      // De index bijwerken, anders staat het kaartje bij het hertekenen weer
      // als "dicht" in beeld.
      const naam = Object.keys(window._entityNameIndex || {}).find(n => window._entityNameIndex[n]?.id === id);
      if (naam) window._entityNameIndex[naam].vis = mode;
      const span = btn.closest('.akte-link');
      if (span) {
        // Een oogje is klein en een misklik onthult iets dat de party nog niet
        // hoorde te weten. Dus: even een weg terug, daarna verdwijnt de knop.
        span.querySelectorAll('.akte-act').forEach(b => b.remove());
        span.insertAdjacentHTML('beforeend',
          `<button class="akte-act akte-act--terug" title="Onthullen ongedaan maken"
             onclick="window.akteSchrijven.onthulTerug('${type}','${id}',this)">${icon('refresh-cw')}</button>`);
        span.querySelector('a')?.classList.remove('wikilink--dicht');
        setTimeout(() => span.querySelector('.akte-act--terug')?.remove(), 12000);
      }
    } catch (e) { alert('Onthullen mislukt: ' + e.message); }
  },

  // Terug naar verborgen. Alleen voor wat je met één klik onthulde: een
  // gevecht dat je startte of een tabel die je rolde draai je hier niet terug.
  async onthulTerug(type, id, btn) {
    try {
      await api.toggleVisibility(type, id, 'hidden');
      const naam = Object.keys(window._entityNameIndex || {}).find(n => window._entityNameIndex[n]?.id === id);
      if (naam) window._entityNameIndex[naam].vis = 'hidden';
      const span = btn.closest('.akte-link');
      if (span) {
        span.querySelector('a')?.classList.add('wikilink--dicht');
        span.querySelectorAll('.akte-act').forEach(b => b.remove());
        span.insertAdjacentHTML('beforeend', `<button class="akte-act akte-act--onthul" title="Onthullen voor de party"
            onclick="window.akteSchrijven.onthul('${type}','${id}','visible',this)">${icon('eye')}</button>
          <button class="akte-act akte-act--vaag" title="Vaag onthullen"
            onclick="window.akteSchrijven.onthul('${type}','${id}','vague',this)">${icon('eye-off')}</button>`);
      }
    } catch (e) { alert('Terugdraaien mislukt: ' + e.message); }
  },

  // Een leeg kaartje aanmaken vanuit de tekst. Je bent aan het schrijven en
  // noemt een naam die nog niet bestaat; dan wil je hem vastleggen, niet eerst
  // naar een ander tabblad. Wat voor kaartje het is, is de enige vraag — de
  // rest vul je later in.
  // **Een eigen venstertje, niet het gedeelde venster.** Dit stond op
  // `app.openModal`, en dat is er maar één: stond daar een bewerkformulier in
  // (je typt `[[Vrouwe Kwartel]]` in de beschrijving van een kaartje en drukt
  // op de plus), dan werd dat formulier vervangen door deze kiezer en na het
  // aanmaken gesloten — met alles wat je nog niet bewaard had erin. Een kiezer
  // die zijn gastheer opeet. Hij hangt nu boven wat er ook staat en laat dat
  // met rust.
  maakPlaceholder(naam) {
    const soorten = [
      ['personages', 'Personage', 'user'],
      ['locaties', 'Locatie', 'map-pin'],
      ['organisaties', 'Organisatie', 'building'],
      ['voorwerpen', 'Voorwerp', 'package'],
      ['documenten', 'Document', 'scroll-text'],
    ];
    document.getElementById('pb-soort-overlay')?.remove();
    const ov = document.createElement('div');
    ov.id = 'pb-soort-overlay';
    ov.className = 'pb-soort-overlay';
    ov.innerHTML = `
      <div class="pb-soort-kaart" role="dialog" aria-label="Kaartje maken">
        <div class="pb-soort-kop">
          <span>Kaartje maken — ${esc(naam)}</span>
          <button type="button" class="pb-soort-sluit" title="Sluiten"
            onclick="window.akteSchrijven.placeholderSluit()">${icon('x')}</button>
        </div>
        <div class="pb-entity-list">
          ${soorten.map(([type, label, ico]) => `
            <button class="pb-entity-item" onclick="window.akteSchrijven.placeholderMaak('${type}','${escArg(naam)}')">
              <span class="pb-entity-icon">${icon(ico)}</span>
              <span class="pb-entity-name">${esc(label)}</span>
            </button>`).join('')}
        </div>
      </div>`;
    // Naast de kaart klikken sluit hem; op de kaart zelf niet.
    ov.addEventListener('click', (e) => { if (e.target === ov) window.akteSchrijven.placeholderSluit(); });
    document.body.appendChild(ov);
    ov.querySelector('.pb-entity-item')?.focus();
  },

  placeholderSluit() { document.getElementById('pb-soort-overlay')?.remove(); },

  async placeholderMaak(type, naam) {
    try {
      // `concept` markeert een plaatshouder: hij bestaat, maar er staat nog
      // niets in. De archieftabs tonen daar een teller op, en zodra je het
      // kaartje bewaart is de vlag weg.
      const ent = await api.createEntity(type, { name: naam, data: { concept: 'true' } });
      // Meteen in de naamindex, anders blijft hij in de tekst "onbekend" tot je
      // de app herlaadt.
      window._entityNameIndex = window._entityNameIndex || {};
      window._entityNameIndex[naam] = { id: ent.id, type, vis: 'hidden', geheimTotaal: 0, geheimOnthuld: 0 };
      this.placeholderSluit();
      _kaartjeErbij(naam, type);
      window._ladeHerlaad?.();
      // De plus in de tekst wijst nu naar een kaartje dat bestaat. Waar die
      // tekst gerenderd staat (een kaartje, de lade) wordt hij bij de volgende
      // hertekening een gewone wikilink; in een tekstvak verandert er niets,
      // want daar staat de kale `[[naam]]`.
      window._showToast?.(`Kaartje voor ${naam} aangemaakt.`);
    } catch (e) { alert('Aanmaken mislukt: ' + e.message); }
  },

  // De geheimen van een kaartje, hier in de tekst. Een kaartje heeft er zelden
  // één — vandaar een lijstje in plaats van blind de eerste onthullen. Zelfde
  // route als het oogje op het kaartje zelf: per regel, per party.
  async geheimen(type, id) {
    let ent = null;
    try { ent = await api.getEntity(type, id); } catch { return alert('Kon het kaartje niet ophalen.'); }
    const regels = window._geheimRegelsUit ? window._geheimRegelsUit(ent.data) : [];
    // De server rekent zelf uit welke regel open staat (`_onthuld`, per regel);
    // de client telt geen posities meer — dat ging mis zodra je regels
    // versleepte of ertussenuit haalde.
    const onthuld = Array.isArray(ent._onthuld) ? ent._onthuld : [];
    window.app.openModal(`Geheimen — ${ent.name || ''}`, '', `
      <div class="dm-feature-section" style="margin:0">
        ${regels.length ? `<div class="pb-entity-list">
          ${regels.map((r, i) => {
            const aan = !!onthuld[i];
            return `<div class="pb-entity-item" style="cursor:default;align-items:flex-start">
              <span class="pb-entity-icon">${icon(aan ? 'lock-open' : 'lock')}</span>
              <span class="pb-entity-name" style="white-space:normal">${esc(r.tekst || '')}</span>
              <button class="dm-btn dm-btn-sm ${aan ? 'dm-btn-ghost' : 'dm-btn-primary'}"
                onclick="window.akteSchrijven.geheimToggle('${type}','${id}',${i},'${escArg(r.id || '')}')">
                ${aan ? 'Weer sluiten' : 'Onthullen'}</button>
            </div>`;
          }).join('')}</div>`
          : '<p class="dm-hint">Dit kaartje heeft geen geheimen.</p>'}
      </div>`);
  },

  async geheimToggle(type, id, index, gid) {
    try {
      await api.toggleSecret(type, id, index, gid);
      // De teller in de index bijwerken, zodat het slotje klopt zonder herladen.
      const naam = Object.keys(window._entityNameIndex || {}).find(n => window._entityNameIndex[n]?.id === id);
      const ent = await api.getEntity(type, id).catch(() => null);
      if (naam && ent) {
        const idx = window._entityNameIndex[naam];
        idx.geheimTotaal  = ent._geheimTotaal ?? idx.geheimTotaal;
        idx.geheimOnthuld = ent._geheimOnthuld ?? idx.geheimOnthuld;
      }
      this.geheimen(type, id);
    } catch (e) { alert('Onthullen mislukt: ' + e.message); }
  },

  // Een beeld tonen loopt via de verborgen sessielog-entry van deze akte —
  // hetzelfde datamodel als de regie-balk en de akte-importer, zodat het beeld
  // ook in het logboek en de carrousel van de speler verschijnt.
  async toonBeeld(fileId, btn, bijschrift = '') {
    btn.disabled = true;
    try {
      const archief = await api.listArchief();
      let entry = (archief.sessieLog || []).find(e =>
        e.hoofdstuk === _ch && /sc[eè]ne-afbeeldingen/i.test(e.korteSamenvatting || ''));
      if (!entry) entry = await api.createSessieLog({ hoofdstuk: _ch, korteSamenvatting: 'Scène-afbeeldingen', datum: '' });
      const bestaand = (entry.images || []).map(img => typeof img === 'string' ? { id: img, caption: '', visible: false } : img);
      const bekend = bestaand.find(i => i.id === fileId);
      if (!bekend) {
        await api.updateSessieLog(entry.id, { images: [...bestaand, { id: fileId, caption: bijschrift, visible: false }] });
      } else if (bijschrift && bekend.caption !== bijschrift) {
        // Het bijschrift in de akte is de bron: pas je het daar aan, dan volgt
        // het logboek. Andersom zou je het op twee plekken moeten bijhouden.
        await api.updateSessieLog(entry.id,
          { images: bestaand.map(i => i.id === fileId ? { ...i, caption: bijschrift } : i) });
      }
      await api.onthulAfbeelding(entry.id, fileId, bijschrift, window._activeGroupId || null);
      btn.innerHTML = `${icon('check')} Getoond`;
      btn.classList.add('is-klaar');
      btn.disabled = false;
      btn.setAttribute('onclick', `window.akteSchrijven.beeldTerug('${entry.id}','${fileId}', this)`);
      btn.title = 'Klik om het weer te verbergen';
    } catch (e) { btn.disabled = false; alert('Tonen mislukt: ' + e.message); }
  },

  async beeldTerug(sessieId, fileId, btn) {
    try {
      await api.verbergAfbeelding(sessieId, fileId, window._activeGroupId || null);
      btn.innerHTML = `${icon('eye')} Toon aan spelers`;
      btn.classList.remove('is-klaar');
      btn.setAttribute('onclick', `window.akteSchrijven.toonBeeld('${fileId}', this)`);
      btn.title = '';
    } catch (e) { alert('Verbergen mislukt: ' + e.message); }
  },

  async startGevecht(naam, btn) {
    if (!_encounters) { try { _encounters = await api.listEncounters(); } catch { _encounters = []; } }
    const enc = _vindOpNaam(_encounters, naam);
    if (!enc) return _geenTreffer(btn, `Geen gevecht "${naam}" gevonden`);
    try { await window.dmPanel.encStart(enc.id); btn.innerHTML = `${icon('check')} Gestart`; btn.classList.add('is-klaar'); }
    catch (e) { alert('Starten mislukt: ' + e.message); }
  },

  async rolTabel(naam, btn) {
    if (!_tabellen) { try { _tabellen = await api.listTables(); } catch { _tabellen = []; } }
    const tabel = _vindOpNaam(_tabellen, naam);
    if (!tabel) return _geenTreffer(btn, `Geen tabel "${naam}" gevonden`);
    const uitslag = _rolTabel(tabel);
    const vak = btn.closest('.regie-blok')?.querySelector('.regie-blok-uitslag');
    if (vak) { vak.hidden = false; vak.innerHTML = `${icon('dice')} ${esc(uitslag)}`; }
  },

  // Een `|`-tabel in de tekst ter plekke rollen. Dezelfde worp als de
  // Tafels-tab; hij hoeft dus niet eerst als tafel opgeslagen te zijn.
  rolInlineTabel(btn) {
    const wrap = btn.closest('.akte-worptabel');
    const vak  = wrap?.querySelector('.akte-worptabel-uitslag');
    let regels; try { regels = JSON.parse(wrap?.dataset.regels || '[]'); } catch { regels = []; }
    const tafel = window.tafels.uitMarkdown(regels);
    if (!tafel) { if (vak) { vak.hidden = false; vak.textContent = 'Deze tabel is niet als worptabel te lezen.'; } return; }
    const r = window.tafels.rol(tafel);
    if (vak) { vak.hidden = false; vak.innerHTML = `${icon('dice')} ${esc(window.tafels.alsTekst(r))}`; }
  },

  // …en hem bewaren, zodat een volgende akte hem kan gebruiken.
  async bewaarInlineTabel(btn) {
    const wrap = btn.closest('.akte-worptabel');
    let regels; try { regels = JSON.parse(wrap?.dataset.regels || '[]'); } catch { regels = []; }
    const tafel = window.tafels.uitMarkdown(regels);
    if (!tafel) { alert('Deze tabel is niet als worptabel te lezen — de eerste kolom moet bereiken bevatten.'); return; }

    const naam = prompt('Onder welke naam bewaren?', tafel.name);
    if (naam === null) return;
    tafel.name = naam.trim() || tafel.name;

    // Bestaat er al een tafel met die naam, dan vragen we het: stilzwijgend een
    // tweede aanmaken geeft een bibliotheek met drie keer "Voorvallen".
    if (!_tabellen) { try { _tabellen = await api.listTables(); } catch { _tabellen = []; } }
    const bestaand = _vindOpNaam(_tabellen, tafel.name);
    if (bestaand && !confirm(`Er is al een tafel "${bestaand.name}". Die overschrijven?`)) return;

    try {
      const bewaard = bestaand
        ? await api.updateTable(bestaand.id, tafel)
        : await api.createTable(tafel);
      _tabellen = bestaand
        ? _tabellen.map(t => (t.id === bewaard.id ? bewaard : t))
        : [..._tabellen, bewaard];
      btn.innerHTML = `${icon('check')} Bewaard`;
      btn.classList.add('is-klaar');
      window._showToast?.(`"${bewaard.name}" staat nu bij de tafels (${tafel.dobbel}, ${tafel.entries.length} regels)`);
    } catch (e) { alert('Bewaren mislukt: ' + e.message); }
  },

  async onthulBuit(naam, btn) {
    if (!_vondsten) { try { _vondsten = (await api.lootEvents())?.events || []; } catch { _vondsten = []; } }
    const v = _vindOpNaam(_vondsten, naam);
    if (!v) return _geenTreffer(btn, `Geen vondst "${naam}" gevonden`);
    try { await window.dmPanel.lootVerdelingOpenen([v.id]); }
    catch (e) { alert('Onthullen mislukt: ' + e.message); }
  },

  // Een missie op het bord verzetten. Hetzelfde als hem daar verslepen, maar
  // op de plek in het verhaal waar het gebeurt. De vorige kolom onthouden we,
  // zodat een misklik één klik terug is — net als bij een onthuld kaartje.
  async zetQuest(kop, btn) {
    const { naam, status } = _questUitKop(kop);
    let lijst = [];
    try { lijst = await api.listQuests(window._activeGroupId || null); } catch {}
    const q = _vindOpNaam(lijst, naam);
    if (!q) return _geenTreffer(btn, `Geen missie "${naam}" gevonden`);
    if (_questStatus(q) === status.key) return _melding(btn, `"${q.title}" staat al op ${status.label}.`);
    const vorige = _questStatus(q);
    try {
      await api.updateQuest(q.id, { status: status.key, groepId: window._activeGroupId || undefined });
      btn.innerHTML = `${icon('check')} ${status.label}`;
      btn.classList.add('is-klaar');
      btn.setAttribute('onclick', `window.akteSchrijven.questTerug('${esc(q.id)}','${esc(vorige)}','${esc(kop).replace(/'/g, "\\'")}', this)`);
      btn.title = `Terug naar ${QUEST_STATUS[vorige]?.label || vorige}`;
    } catch (e) { _melding(btn, 'Verzetten mislukt: ' + e.message); }
  },

  async questTerug(id, vorige, kop, btn) {
    const { status, genoemd } = _questUitKop(kop);
    try {
      await api.updateQuest(id, { status: vorige, groepId: window._activeGroupId || undefined });
      btn.innerHTML = `${icon('pin')} ${genoemd ? `Naar ${status.label}` : 'Beschikbaar maken'}`;
      btn.classList.remove('is-klaar');
      btn.setAttribute('onclick', `window.akteSchrijven.zetQuest('${esc(kop).replace(/'/g, "\\'")}', this)`);
      btn.title = '';
    } catch (e) { _melding(btn, 'Terugdraaien mislukt: ' + e.message); }
  },

  // Een geluid laten horen aan iedereen. Zelfde weg als het oogje in de
  // Geluiden-tab en de regie-balk: een `sound:reveal` naar de hele campagne.
  // In de kop staat de naam uit de bibliotheek; "loop" of "herhaal" erachter
  // laat hem doorlopen — dezelfde afspraak als bij een muziekblok.
  // `aardbeving` of `aardbeving · De grond scheurt open`: de preset (op id of op
  // naam) en eventueel een eigen tekst. Wat het effect doet staat in de
  // catalogus; de Saving Throw en de uitslag handel je af in het paneel dat dan
  // bovenin verschijnt.
  async startOmgeving(kop, btn) {
    const [eerste, ...rest] = String(kop || '').split(/\s*[·|]\s*/);
    const cat = await api.omgevingPresets().catch(() => null);
    const norm = (t) => String(t || '').toLowerCase().trim();
    const p = (cat?.presets || []).find(x => norm(x.id) === norm(eerste) || norm(x.label) === norm(eerste));
    const tekst = rest.join(' · ').trim();
    if (!p && !kop) return _geenTreffer(btn, 'Geen effect genoemd');
    btn.disabled = true;
    try {
      await api.omgevingStart(p ? { preset: p.id, ...(tekst ? { tekst } : {}) } : { preset: 'eigen', tekst: kop });
      btn.innerHTML = `${icon('check')} Op tafel`;
      btn.classList.add('is-klaar');
      btn.disabled = false;
    } catch (e) { btn.disabled = false; _melding(btn, 'Mislukt: ' + e.message); }
  },

  async laatHoren(kop, btn) {
    const herhaal = /\b(loop|herhaal)\b/i.test(kop);
    const naam = String(kop || '').replace(/\s*[·:|]?\s*\b(loop|herhaal)\b\s*/i, '').trim();
    const lijst = (await _mediaLaden()).filter(m => m.type === 'audio');
    const m = _vindOpNaam(lijst, naam);
    if (!m) return _geenTreffer(btn, `Geen geluid "${naam}" in de bibliotheek`);
    btn.disabled = true;
    try {
      await api.revealSound({ fileId: m.id, label: m.naam || '', loop: herhaal });
      btn.innerHTML = `${icon('check')} Klinkt`;
      btn.classList.add('is-klaar');
      btn.disabled = false;
    } catch (e) { btn.disabled = false; _melding(btn, 'Afspelen mislukt: ' + e.message); }
  },

  async openKaart(naam, btn) {
    let kaarten = [];
    try { kaarten = await api.listDungeons(); } catch {}
    const k = _vindOpNaam(kaarten, naam);
    if (!k) return _geenTreffer(btn, `Geen kaart "${naam}" gevonden`);
    window._openKaartFullscreen?.('dungeon', k.id);
  },

  // Gunnen, niet uitvoeren: elke aanwezige speler krijgt een level-up
  // klaargezet en kiest zelf zijn HP. Dezelfde route als de knop in het
  // rustpaneel — één plek waar dit echt gebeurt.
  async geefLevelUp(kop, btn) {
    if (!confirm('Voor iedereen die vanavond meedoet een level-up klaarzetten?')) return;
    if (btn) btn.disabled = true;
    try {
      const r = await api.post('/party/level-up-tegoed', { aantal: 1 });
      if (btn) { btn.innerHTML = `${icon('check')} Klaargezet`; btn.classList.add('is-klaar'); }
      window._showToast?.(`Level-up klaargezet voor ${r.spelers?.length || 0} speler(s).`);
    } catch (e) {
      if (btn) btn.disabled = false;
      alert('Klaarzetten mislukt: ' + (e.message || '?'));
    }
  },

  startRust(kop, btn) {
    // De rust-knop van de regie-balk kent de keuzes al (lang/kort, veld/herberg);
    // hier openen we datzelfde menu in plaats van er een tweede van te maken.
    window.dmPanel.rustMenu?.({ currentTarget: btn, preventDefault() {}, stopPropagation() {} });
  },

  // ── Een blok bijstellen ─────────────────────────────────────────────────
  // Het potlood op een regieblok. Je verandert de kop (en daarmee waar het
  // blok naar wijst) zonder in de tekst te hoeven zoeken. Wat er in de tekst
  // gebeurt is één regel vervangen — de rest blijft letterlijk staan.
  blokBewerk(soort, kop, regel = null) {
    const blok = REGIE_BLOKKEN[soort] || {};
    const metKiezer = ['gevecht', 'tabel', 'buit', 'kaart', 'kamer', 'quest', 'geluid', 'omgeving'].includes(soort);
    window.app.openModal(`${blok.label || soort} bijstellen`, '', `
      <div class="dm-feature-section" style="margin:0">
        <div class="dm-form-row">
          <label class="dm-form-label">${esc(soort === 'check' ? 'De check' : soort === 'rust' ? 'Soort rust' : 'Waar wijst dit blok naar?')}</label>
          <input class="dm-input" id="blok-kop" value="${esc(kop || '')}"
                 placeholder="${esc(blok.hint || '')}">
        </div>
        ${metKiezer ? `<div class="dm-feature-row">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.akteSchrijven.blokKies('${soort}')">
            ${icon('search')} Kies uit de campagne</button>
        </div>` : ''}
        <p class="dm-hint">${esc(blok.hint || '')}</p>
      </div>
      <div class="dm-feature-row" style="justify-content:flex-end">
        <button class="dm-btn dm-btn-danger" onclick="window.akteSchrijven.blokWeg('${soort}','${escArg(kop)}',${Number.isInteger(regel) ? regel : 'null'})">
          ${icon('trash')} Blok verwijderen</button>
        <button class="dm-btn dm-btn-ghost" onclick="window.app.closeModal()">Annuleren</button>
        <button class="dm-btn dm-btn-primary" onclick="window.akteSchrijven.blokBewaar('${soort}','${escArg(kop)}',${Number.isInteger(regel) ? regel : 'null'})">
          ${icon('save')} Opslaan</button>
      </div>`);
  },

  // De kiezer van het invoegmenu, maar dan om een bestaand blok bij te stellen:
  // hij vult het veld in plaats van een nieuw blok neer te zetten.
  async blokKies(soort) {
    const vul = (naam) => { const el = document.getElementById('blok-kop'); if (el) el.value = naam; };
    const bewaarModal = document.getElementById('m-body')?.innerHTML;
    if (soort === 'gevecht') {
      const lijst = await api.listEncounters().catch(() => []);
      return _kiezer('Gevecht kiezen', (lijst || []).map(e => ({ naam: e.name || 'Gevecht', icoon: 'swords' })),
        (r) => { window.app.openModal('Gevecht bijstellen', '', bewaarModal); vul(r.naam); });
    }
    if (soort === 'tabel') {
      const lijst = await api.listTables().catch(() => []);
      return _kiezer('Tabel kiezen', (lijst || []).map(t => ({ naam: t.name || 'Tabel', icoon: 'dice' })),
        (r) => { window.app.openModal('Tabel bijstellen', '', bewaarModal); vul(r.naam); });
    }
    if (soort === 'buit') {
      const lijst = (await api.lootEvents().catch(() => ({})))?.events || [];
      return _kiezer('Vondst kiezen', lijst.map(v => ({ naam: v.naam || 'Vondst', icoon: 'vault' })),
        (r) => { window.app.openModal('Buit bijstellen', '', bewaarModal); vul(r.naam); });
    }
    if (soort === 'omgeving') {
      const cat = await api.omgevingPresets().catch(() => null);
      return _kiezer('Effect kiezen', (cat?.presets || []).filter(p => p.id !== 'eigen').map(p => ({ naam: p.label, icoon: p.icoon, id: p.id })),
        (r) => { window.app.openModal('Omgeving bijstellen', '', bewaarModal); vul(r.id); });
    }
    if (soort === 'geluid') {
      const lijst = (await _mediaLaden()).filter(m => m.type === 'audio');
      return _kiezer('Geluid kiezen', lijst.map(m => ({ naam: m.naam || m.id, icoon: 'volume-2' })),
        (r) => { window.app.openModal('Geluid bijstellen', '', bewaarModal); vul(r.naam); });
    }
    if (soort === 'quest') {
      const lijst = await api.listQuests(window._activeGroupId || null).catch(() => []);
      return _kiezer('Missie kiezen', (lijst || []).map(q => ({ naam: q.title || 'Missie', icoon: 'pin' })),
        (r) => { window.app.openModal('Missie bijstellen', '', bewaarModal); vul(r.naam); });
    }
    const kaarten = await api.listDungeons().catch(() => []);
    if (soort === 'kaart') {
      return _kiezer('Kaart kiezen', (kaarten || []).map(k => ({ naam: k.name || 'Kaart', icoon: 'castle' })),
        (r) => { window.app.openModal('Kaart bijstellen', '', bewaarModal); vul(r.naam); });
    }
    const rijen = [];
    for (const k of (kaarten || [])) for (const r of (k.rooms || [])) if (r.name) rijen.push({ naam: `${k.name} · ${r.name}`, icoon: 'door-open' });
    return _kiezer('Kamer kiezen', rijen, (r) => { window.app.openModal('Kamer bijstellen', '', bewaarModal); vul(r.naam); });
  },

  blokBewaar(soort, oudeKop, regel = null) {
    const nieuw = document.getElementById('blok-kop')?.value.trim() ?? '';
    _blokRegelVervang(soort, oudeKop, `> [!${soort}]${nieuw ? ' ' + nieuw : ''}`, regel);
    window.app.closeModal();
  },

  blokWeg(soort, kop, regel = null) {
    if (!confirm('Dit blok uit de tekst halen?')) return;
    _blokRegelVervang(soort, kop, null, regel);
    window.app.closeModal();
  },

  // Het statblok van een genoemd wezen. We zoeken in de monsterbibliotheek van
  // de campagne; staat hij er niet, dan zegt de knop dat — de link naar de bron
  // blijft dan over.
  async statblok(naam, btn) {
    let monsters = [];
    try { monsters = await api.listMonsters(); } catch {}
    const lijst = Array.isArray(monsters) ? monsters : (monsters.monsters || []);
    const m = _vindOpNaam(lijst, naam);
    if (!m) { btn.title = `"${naam}" staat niet in de monsterbibliotheek`; btn.classList.add('is-leeg'); return; }
    const { renderStatblock } = await import('./render-statblock.js?v=10');
    window.app.openModal(m.name || naam, '', `<div class="sb-modal-body">${renderStatblock(m, { kop: false })}</div>`);
    window.glossary?.applyDom?.(document.querySelector('#modal-overlay .sb-modal-body'));
    window.spreuken?.linkInDom?.(document.querySelector('#modal-overlay .sb-modal-body'));
  },

  // Een kamer van een dungeon onthullen. Schrijfwijze: `[!kamer] Crypte · Grafkelder`
  // — kaart en kamer gescheiden door een punt, een streepje of een dubbele punt,
  // want zo schrijf je het ook op. Zonder kamer geeft hij de party alleen
  // toegang tot de kaart.
  async onthulKamer(kop, btn) {
    const [kaartNaam, kamerNaam] = String(kop || '').split(/\s*[·:>|–-]\s*/);
    let kaarten = [];
    try { kaarten = await api.listDungeons(); } catch {}
    const kaart = _vindOpNaam(kaarten, kaartNaam);
    if (!kaart) return _geenTreffer(btn, `Geen dungeonkaart "${kaartNaam || kop}" gevonden`);
    const gid = window._activeGroupId;
    if (!gid) return _melding(btn, 'Geen actieve groep — kies er eerst een.');
    try {
      await api.grantDungeonAccess(kaart.id, gid);
      if (kamerNaam) {
        const kamer = (kaart.rooms || []).find(r => (r.name || '').toLowerCase().includes(kamerNaam.trim().toLowerCase()));
        if (!kamer) return _geenTreffer(btn, `"${kamerNaam.trim()}" staat niet op deze kaart`);
        await api.revealDungeonRoom(kaart.id, { roomId: kamer.id, groupId: gid });
      }
      btn.innerHTML = `${icon('check')} Onthuld`;
      btn.classList.add('is-klaar');
      if (kamerNaam) {
        btn.setAttribute('onclick', `window.akteSchrijven.kamerTerug('${esc(kaart.id)}','${esc(kop).replace(/'/g, "\\'")}', this)`);
        btn.title = 'Klik om de kamer weer dicht te doen';
      }
    } catch (e) { _melding(btn, 'Onthullen mislukt: ' + e.message); }
  },

  // De kamer weer dichtdoen. De toegang tot de kaart laten we staan: die geef
  // je bewust, en hem intrekken is zelden wat je bedoelt.
  async kamerTerug(kaartId, kop, btn) {
    const kamerNaam = String(kop || '').split(/\s*[·:>|–-]\s*/)[1];
    const gid = window._activeGroupId;
    try {
      const kaarten = await api.listDungeons();
      const kaart = (kaarten || []).find(k => k.id === kaartId);
      const kamer = (kaart?.rooms || []).find(r => (r.name || '').toLowerCase().includes((kamerNaam || '').trim().toLowerCase()));
      if (kamer) await api.hideDungeonRoom(kaartId, { roomId: kamer.id, groupId: gid });
      btn.innerHTML = `${icon('eye')} Onthullen`;
      btn.classList.remove('is-klaar');
      btn.setAttribute('onclick', `window.akteSchrijven.onthulKamer('${esc(kop).replace(/'/g, "\\'")}', this)`);
      btn.title = '';
    } catch (e) { _melding(btn, 'Terugdraaien mislukt: ' + e.message); }
  },

  // Muziek. In de kop staat de Spotify-uri (die plak je uit Spotify) of de naam
  // van een nummer; in dat laatste geval zoeken we hem op.
  async startMuziek(kop, btn) {
    const tekst = String(kop || '').trim();
    let uri = tekst.startsWith('spotify:') ? tekst : '';
    try {
      if (!uri) {
        const treffers = await api.spotifyZoek(tekst);
        uri = (treffers || [])[0]?.uri || '';
        if (!uri) return _geenTreffer(btn, `Niets gevonden voor "${tekst}"`);
      }
      await api.spotifySpeel({ uri, herhaal: /herhaal|loop/i.test(tekst) });
      btn.innerHTML = `${icon('check')} Speelt`;
      btn.classList.add('is-klaar');
    } catch (e) {
      _melding(btn, e.message + (/gekoppeld/i.test(e.message) ? ' Koppel Spotify bij Instellingen → Muziek.' : ''));
    }
  },

  // Een brief versturen: de kop is het onderwerp, de inhoud van het blok is de
  // brief. Cinematisch, zoals vanuit de regie-balk — de speler krijgt de
  // verzegelde envelop.
  async stuurBrief(onderwerp, tekst, btn) {
    if (!String(tekst || '').trim()) return _melding(btn, 'Dit blok heeft geen brieftekst — schrijf hem onder de kop.');
    // De enige handeling die iets de deur uit stuurt en niet terug te draaien
    // is. Een gevecht kun je afbreken en een onthulling terugzetten; een brief
    // ligt bij de spelers zodra je klikt.
    if (!confirm(`"${onderwerp || 'Een brief'}" nu versturen naar de party?`)) return;
    const gid = window._activeGroupId;
    try {
      await api.sendPost({
        titel: onderwerp || 'Een brief', tekst, afzender: '', datum: '', thema: '',
        groepId: gid || null, cinematic: true,
      });
      btn.innerHTML = `${icon('check')} Verstuurd`;
      btn.classList.add('is-klaar');
    } catch (e) { _melding(btn, 'Versturen mislukt: ' + e.message); }
  },

  // De voorleestekst naar het tafelscherm. Alleen daarheen: de spelers horen
  // hem, ze hoeven hem niet op hun telefoon mee te lezen.
  async naarTafel(tekst, btn) {
    try {
      // De kop van de sectie waar dit blok in staat gaat mee: op het
      // tafelscherm weten de spelers dan waar ze zijn, en het vel ziet er niet
      // uit als een losse alinea in het donker.
      let kop = '';
      let el = btn.closest('.regie-blok')?.previousElementSibling;
      while (el && !kop) { if (/^H[1-6]$/.test(el.tagName)) kop = el.textContent.trim(); el = el.previousElementSibling; }
      await api.post('/display/tekst', { tekst, kop });
      btn.innerHTML = `${icon('check')} Op tafel`;
      btn.classList.add('is-klaar');
    } catch (e) { _melding(btn, 'Sturen mislukt: ' + e.message); }
  },

  async inlezen(file, invoer) {
    if (!file) return;
    if (_ta()?.value.trim() && !confirm('De huidige tekst wordt vervangen. Doorgaan?')) {
      if (invoer) invoer.value = '';
      return;
    }
    const tekst = await file.text();
    const ta = _ta();
    // Alleen het verschil gaat erin, dus Ctrl+Z zet je oude tekst terug.
    if (invoer) invoer.value = '';
    zetAlles(ta, tekst);
    _herteken();
  },

  // Exporteren in plaats van kopiëren: je krijgt het hoofdstuk als `.md`-bestand,
  // dat je in je vault kunt zetten. Het klembord deed maar de helft — tekst
  // selecteren en Ctrl+C kan een tekstvak zelf ook.
  exporteer() {
    document.getElementById('akte-bestand-menu')?.classList.add('hidden');
    const tekst = _ta()?.value ?? _tekst;
    const naam = (_titel || _ch || 'akte').replace(/[^\w\u00c0-\u024f -]+/g, '').trim() || 'akte';
    const url = URL.createObjectURL(new Blob([tekst], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${naam}.md`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },

  async sluit() {
    _slashDicht();
    const klaar = await _bewaarder?.nu();
    // Staat er nog een vraag open, dan beslis je die eerst.
    if (_bewaarder?.botst) { document.getElementById('akte-botsing')?.scrollIntoView({ block: 'nearest' }); return; }
    if (klaar === false) window._showToast?.('Nog niet bewaard. Je tekst ligt als kladje in deze browser en staat er weer als je de akte opent.');
    if (!(await bladBewaar()) && !confirm('Je instellingen zijn nog niet bewaard: er is geen verbinding. Toch sluiten?')) return;
    bladWeg();
    _bewaarder?.weg(); _bewaarder = null;
    _uit?.abort(); clearTimeout(_splitTimer); clearTimeout(_draadTimer);
    document.body.classList.remove('akte-schrijf-open');
    document.getElementById('akte-schrijf-overlay')?.remove();
    _ch = null;
    window._logboekVerversen?.();
    window._onAkteBeheerChange?.();
  },
};

// Een vers kaartje: de naam is nu bekend, dus het rode puntje gaat weg.
function _kaartjeErbij(naam, type) {
  _bron.kaartje = [...(_bron.kaartje || []), { naam, bij: _SOORT_NAAM[type], icoon: _SOORT_ICOON[type] }].sort((a, b) => a.naam.localeCompare(b.naam));
  _namen?.add(plat(naam));
  _herteken();
}

// De lade tijdens het spelen werkt met dezelfde module: die moet weten welke
// akte er loopt, anders belandt een getoond beeld in de sessielog van niemand.
export function zetAkte(chapterKey, tekst, versie = null) {
  _ch = chapterKey;
  _tekst = String(tekst || '');
  _akteVersie = versie;
  _mediaLaden();
}

// ── Openen ───────────────────────────────────────────────────────────────────
export async function openAkteSchrijven(chapterKey, titel, stand = 'schrijven') {
  if (!window.app?.isDM?.()) return;
  // Zonder de tekst van de server openen we niet: dan zou een leeg vel over je hoofdstuk heen bewaren.
  let regie;
  try { regie = await api.akteRegie(chapterKey); }
  catch (e) { window._showToast?.('Kon de akte niet openen: ' + e.message); return; }
  _uit?.abort(); _uit = new AbortController();
  _ch = chapterKey;
  _titel = _kopVan(regie) || titel || chapterKey;
  _split = _blad = false;
  _tekst = regie.tekst || '';
  let el = document.getElementById('akte-schrijf-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'akte-schrijf-overlay';
    document.body.appendChild(el);
  }
  el.className = 'akte-schrijf-overlay';
  document.body.classList.add('akte-schrijf-open');
  _bron = {}; _namen = _naslag = null;
  _teken();
  _bewaarder = maakAkteBewaarder({
    lees: () => _ta()?.value ?? _tekst,
    stuur: (tekst, versie) => _stuurTekst(chapterKey, tekst, versie),
    vervang: (tekst) => { zetAlles(_ta(), tekst); },
    kladje: maakConcept(`akteKladje:${campagneUitUrl()}:${chapterKey}`),
    meld: _meld, vraag: _vraagBotsing,
  });
  if (_bewaarder.begin(_tekst, regie.versie) === 'terug') window._showToast?.('Je kladje van de vorige keer is teruggezet.');
  const ta = _ta();
  ta.setSelectionRange(0, 0); _rol().scrollTop = 0;
  if (stand === 'blad') window.akteSchrijven.stand('blad'); else ta.focus({ preventScroll: true });
  _bronnenLaden();
}
