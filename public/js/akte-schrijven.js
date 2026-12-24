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

import { api } from './api.js?v=334';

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

// Van wie is deze brief? Een brief in een akte draagt zijn afzender al: hij staat
// eronder. Zonder dit stond er op het tafelscherm "van onbekend", met de naam
// twee regels lager. Alleen de laatste regel telt, en alleen als hij los staat
// (witregel erboven), kort is, met een hoofdletter begint en geen zin is —
// anders wordt "Kom snel!" de afzender. Herkent hij niets, dan blijft het leeg.
function _afzenderUitBrief(tekst) {
  const regels = String(tekst || '').trimEnd().split('\n').map(r => r.trim());
  if (regels.length < 3) return '';
  const laatste = regels[regels.length - 1].replace(/^[*_]+|[*_]+$/g, '').replace(/^[-–—]\s*/, '');
  const los = regels[regels.length - 2] === '' || /^--handtekening--$/i.test(regels[regels.length - 2]);
  return los && laatste.length <= 60 && /^\p{Lu}/u.test(laatste) && !/[!?:;…]$|[^.]{4,}\.$/.test(laatste) ? laatste : '';
}

// ── Staat ────────────────────────────────────────────────────────────────────
let _ch       = null;     // aktesleutel
let _titel    = '';
let _tekst    = '';
let _bewaard  = true;
let _timer    = null;
let _voorbeeld = false;   // kijken/spelen in plaats van schrijven
let _split     = false;   // schrijven én zien, naast elkaar
let _splitTimer = null;
let _namenZonder = null;  // hoeveel [[namen]] nog geen kaartje hebben (null = nog niet geteld)
let _acties    = false;   // echte knoppen (alleen in de lade tijdens het spelen)
let _potloden  = false;   // blokken bijstellen (schrijfscherm én lade)
let _encounters = null;   // lazy: naam → encounter
let _tabellen  = null;
let _vondsten  = null;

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
// Tijdens het schrijven, niet op een knop: je bent aan het schrijven, niet aan
// het administreren. Wel gebundeld — anders is elke aanslag een verzoek.
function _merkVuil() {
  _bewaard = false;
  _zetStatus();
  clearTimeout(_timer);
  _timer = setTimeout(_bewaar, 1200);
}

async function _bewaar() {
  clearTimeout(_timer);
  const ta = _ta();
  if (!ta || !_ch) return;
  const waarde = ta.value;
  try {
    await api.saveAkteTekst(_ch, waarde);
    _tekst = waarde;
    _bewaard = true;
    // De client houdt zijn eigen meta bij; anders toont de Aktes-tab de oude tekst.
    const hk = window.app?.state?.meta?.hoofdstukken;
    if (hk) { hk[_ch] = hk[_ch] || {}; hk[_ch].tekst = waarde; }
    _zetStatus();
    _telNamen();
  } catch (e) {
    _bewaard = false;
    _zetStatus('Opslaan mislukt: ' + e.message);
  }
}

// Hoeveel genoemde namen hebben nog geen kaartje? Dat getal staat op de knop,
// zodat je zonder klikken ziet of er werk ligt. Alleen na een opslagbeurt: de
// server leest de bewaarde tekst.
async function _telNamen() {
  if (!_ch) return;
  try {
    const namen = (await api.akteNamen(_ch)).namen || [];
    _namenZonder = namen.filter(n => !n.kaartje).length;
  } catch { _namenZonder = null; }
  const knop = document.querySelector('.akte-schrijf-kop-acties .dm-btn');
  if (!knop) return;
  const badge = knop.querySelector('.akte-badge');
  if (_namenZonder) {
    if (badge) badge.textContent = _namenZonder;
    else knop.insertAdjacentHTML('beforeend', ` <span class="akte-badge">${_namenZonder}</span>`);
  } else badge?.remove();
}

function _zetStatus(fout) {
  const el = document.getElementById('akte-schrijf-status');
  if (!el) return;
  el.textContent = fout || (_bewaard ? 'bewaard' : 'opslaan…');
  el.classList.toggle('is-fout', !!fout);
}

// ── Invoegen ─────────────────────────────────────────────────────────────────
// Alles gaat door één deur: tekst op de cursorpositie, of om de selectie heen.
// `blok` zet er lege regels omheen (een kader staat los); `marker` is voor de
// tekens waar je zélf achter doorschrijft — `## ` en `- `. Die krijgen wel lucht
// ervóór maar geen lege regel erná, anders staat je cursor twee regels verderop
// en typ je naast je eigen kop.
function _voegIn(tekst, { blok = false, marker = false } = {}) {
  const ta = _ta();
  if (!ta) return;
  const s = ta.selectionStart, e = ta.selectionEnd;
  let invoeg = tekst;
  if (blok || marker) {
    const voor = ta.value.slice(0, s);
    const nodig = voor && !voor.endsWith('\n\n') ? (voor.endsWith('\n') ? '\n' : '\n\n') : '';
    invoeg = nodig + tekst + (marker ? '' : '\n\n');
  }
  ta.setRangeText(invoeg, s, e, 'end');
  ta.focus();
  _merkVuil();
  _tekenSecties();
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
function _kiezer(titel, rijen, opPick, leegTekst = 'Niets gevonden.', metNieuw = false) {
  window.app.openModal(titel, '', `
    <div class="dm-feature-section" style="margin:0">
      <div class="pb-zoek-rij">
        ${icon('search', { cls: 'pb-zoek-icoon' })}
        <input class="dm-input" id="akte-kies-zoek" autofocus placeholder="Zoeken…"
               oninput="window.akteSchrijven._filter(this.value)">
      </div>
      ${metNieuw ? `<div class="dm-feature-row" style="margin:-2px 0 6px">
        <button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window.akteSchrijven.nieuwUitZoek()">
          ${icon('plus')} Nieuw kaartje met de getypte naam</button>
      </div>` : ''}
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
  _potloden = acties === undefined ? _voorbeeld || _split : !!acties;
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

// ── Tekenen ──────────────────────────────────────────────────────────────────
function _tekenSecties() {
  const host = document.getElementById('akte-schrijf-secties');
  if (!host) return;
  const secties = _secties(_ta()?.value ?? _tekst);
  host.innerHTML = secties.length
    ? secties.map((s, i) => `
        <button class="akte-sectie-knop akte-sectie-knop--n${s.niveau}" draggable="true" data-sectie="${i}"
          title="Slepen om te verplaatsen"
          onclick="window.akteSchrijven.naarSectie(${s.regel})">${esc(s.titel || '(zonder titel)')}</button>`).join('')
      + `<div class="akte-sectie-eind" data-sectie="${secties.length}"></div>`
    : `<p class="dm-hint">Nog geen secties. Begin een regel met <code>##</code>.</p>`;
  _sectiesSlepen(host, secties);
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
      if (!el.classList.contains('akte-sectie-knop')) return;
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
  if (ta) { ta.value = nieuw; ta.focus(); }
  _tekst = nieuw;
  _merkVuil();
  _tekenSecties();
  if (_voorbeeld || _split) _tekenVoorbeeld();
}

// ── Meelopen ─────────────────────────────────────────────────────────────────
// Naast elkaar stond het voorbeeld stil: je schreef onderaan en keek naar de
// eerste alinea. Een tekstvak wil niet zeggen op welke pixel een bronregel
// staat — zachte afbrekingen tellen mee, dus "regel x regelhoogte" klopt niet
// zodra er een alinea omloopt.
//
// Dus meten we het in een onzichtbare kopie met dezelfde breedte, hetzelfde
// lettertype en dezelfde marges: een span per bronregel, en `offsetTop` zegt
// waar hij staat. Die kopie wordt alleen opnieuw opgebouwd als de tekst of de
// breedte verandert.
let _spiegelCache = { tekst: null, breedte: 0, tops: [] };
function _regelTops() {
  const ta = _ta();
  if (!ta) return [];
  const tekst = ta.value, breedte = ta.clientWidth;
  if (_spiegelCache.tekst === tekst && _spiegelCache.breedte === breedte) return _spiegelCache.tops;
  let sp = document.getElementById('akte-schrijf-spiegel');
  if (!sp) {
    sp = document.createElement('div');
    sp.id = 'akte-schrijf-spiegel';
    sp.className = 'akte-schrijf-spiegel';
    document.body.appendChild(sp);
  }
  const st = getComputedStyle(ta);
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing',
                   'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'textIndent',
                   'wordSpacing', 'wordBreak', 'overflowWrap', 'tabSize']) {
    sp.style[k] = st[k];
  }
  sp.style.width = breedte + 'px';
  sp.textContent = '';
  for (const regel of tekst.split('\n')) {
    const el = document.createElement('span');
    // Een lege regel heeft geen hoogte zonder iets erin; een zero-width spatie
    // geeft hem er een zonder dat hij breder wordt.
    el.textContent = regel || '\u200b';
    sp.appendChild(el);
    sp.appendChild(document.createTextNode('\n'));
  }
  const tops = [...sp.querySelectorAll('span')].map(el => el.offsetTop);
  _spiegelCache = { tekst, breedte, tops };
  return tops;
}

// De bronregel die bovenaan in beeld staat, en hoe ver je er doorheen bent.
function _regelBovenaan() {
  const ta = _ta();
  const tops = _regelTops();
  if (!ta || !tops.length) return null;
  const y = ta.scrollTop;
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
  const ta = _ta();
  if (ta && ta.scrollTop <= 0) { host.scrollTop = 0; return; }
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
  // In de **Spelen**-stand horen de knoppen erbij: dat is wat de knop belooft
  // ("de akte zoals je hem speelt") en wat het boekje zegt. Naast elkaar
  // schrijf je, en dan zijn het alleen de potloden.
  host.innerHTML = regieNaarHtml(_ta()?.value ?? _tekst, _voorbeeld ? { acties: true } : undefined)
    || '<p class="dm-hint">Nog niets geschreven.</p>';
  _merkCursor();
  _syncVoorbeeld();
}

// ── Invoegen ─────────────────────────────────────────────────────────────────
// Twaalf pillen naast elkaar leest als een gereedschapskist waar je doorheen
// moet zoeken. Wat je in élke alinea gebruikt staat los (sectie, kaartje,
// beeld); de rest zit onder één knop, gegroepeerd, met de sneltoets erbij —
// want wie een hoofdstuk schrijft houdt zijn handen op het toetsenbord.
const INVOEG_MENU = [
  { groep: 'Tekst', items: [
    { id: 'kop',       label: 'Sectie',        icon: 'scroll-text', toets: 'S', hint: 'Een nieuwe sectie (##)' },
    { id: 'lijst',     label: 'Lijst',         icon: 'clipboard-list', toets: 'L', hint: 'Opsomming; Enter maakt de volgende regel' },
    { id: 'lijst-nr',  label: 'Genummerd',     icon: 'clipboard-list', toets: 'N', hint: 'Een reeks die op volgorde gebeurt' },
    { id: 'citaat',    label: 'Citaat',        icon: 'quote',       toets: 'Q', hint: 'Aangehaalde tekst — een lied, een inscriptie' },
    { id: 'breuk',     label: 'Scènebreuk',    icon: 'minus',       toets: 'H', hint: 'Een sprong in tijd of plaats' },
    { id: 'tabel-md',  label: 'Tabel',         icon: 'square',      toets: 'T', hint: 'Een tabel met koppen' },
    { id: 'voorlezen', label: 'Voorlezen',     icon: 'quote',       toets: 'V', hint: 'Wat je letterlijk voorleest — met knop naar het tafelscherm' },
    { id: 'dm',        label: 'Notitie',       icon: 'eye-off',     toets: 'D', hint: 'Alleen voor jou' },
    { id: 'check',     label: 'Check',         icon: 'target',      toets: 'C', hint: 'Een DC als aantekening' },
  ]},
  { groep: 'Verwijzen', items: [
    { id: 'kaartje',   label: 'Kaartje',       icon: 'user',        toets: 'K', hint: 'Verwijs naar een kaartje — [[Naam]]' },
    { id: 'beeld',     label: 'Beeld',         icon: 'image',       toets: 'B', hint: 'Een afbeelding uit de bibliotheek' },
    { id: 'kaart',     label: 'Plattegrond',   icon: 'castle',      toets: 'P', hint: 'Een dungeonkaart om te openen' },
    { id: 'kamer',     label: 'Kamer',         icon: 'door-open',   toets: 'A', hint: 'Eén kamer onthullen' },
  ]},
  { groep: 'Gebeurt er iets', items: [
    { id: 'gevecht',   label: 'Gevecht',       icon: 'swords',      toets: 'G', hint: 'Een encounter die je hier start' },
    { id: 'tabel',     label: 'Worptabel',     icon: 'dice',        toets: 'W', hint: 'Een tabel uit de campagne om te rollen' },
    { id: 'buit',      label: 'Buit',          icon: 'vault',       toets: 'U', hint: 'Een vondst om te onthullen' },
    { id: 'brief',     label: 'Brief',         icon: 'mail',        toets: 'R', hint: 'Een brief die je hier verstuurt' },
    { id: 'muziek',    label: 'Muziek',        icon: 'music',       toets: 'M', hint: 'Een nummer of afspeellijst' },
    { id: 'rust',      label: 'Rust',          icon: 'moon',        toets: 'E', hint: 'Lange of korte rust' },
    { id: 'levelup',   label: 'Level omhoog',  icon: 'sparkles',    toets: 'O', hint: 'Zet voor de hele party een level-up klaar' },
    { id: 'quest',     label: 'Missie',        icon: 'pin',         toets: 'I', hint: 'Een missie op het bord zetten of verderzetten' },
    { id: 'geluid',    label: 'Geluid',        icon: 'volume-2',    toets: 'Z', hint: 'Een geluid uit de bibliotheek, hier laten horen' },
    { id: 'omgeving',  label: 'Omgeving',      icon: 'mountain',    toets: 'F', hint: 'De grond beeft, het water stijgt — met Saving Throw' },
  ]},
];
const _INVOEG_OP_TOETS = {};
for (const g of INVOEG_MENU) for (const it of g.items) _INVOEG_OP_TOETS[it.toets.toLowerCase()] = it.id;

function _invoegBalk() {
  const menu = INVOEG_MENU.map(g => `
    <div class="akte-invoeg-groep">${esc(g.groep)}</div>
    ${g.items.map(it => `
      <button class="akte-invoeg-item" title="${esc(it.hint)}"
        onclick="window.akteSchrijven.invoegen('${it.id}')">
        ${icon(it.icon)} <span>${esc(it.label)}</span>
        <kbd>Alt+${esc(it.toets)}</kbd>
      </button>`).join('')}`).join('');
  return `
    <div class="akte-invoeg-balk">
      <div class="akte-invoeg-wrap">
        <button class="akte-invoeg-btn akte-invoeg-hoofd" onclick="window.akteSchrijven.menu(event)"
          title="Iets invoegen (Alt + letter)">${icon('plus')} Invoegen <span class="akte-invoeg-pijl">▾</span></button>
        <div class="akte-invoeg-menu hidden" id="akte-invoeg-menu">${menu}</div>
      </div>
      <span class="akte-invoeg-sep"></span>
      <button class="akte-invoeg-btn" title="Een nieuwe sectie (Alt+S)" onclick="window.akteSchrijven.invoegen('kop')">${icon('scroll-text')} Sectie</button>
      <button class="akte-invoeg-btn" title="Verwijs naar een kaartje (Alt+K)" onclick="window.akteSchrijven.invoegen('kaartje')">${icon('user')} Kaartje</button>
      <button class="akte-invoeg-btn" title="Een afbeelding of geluid (Alt+B)" onclick="window.akteSchrijven.invoegen('beeld')">${icon('image')} Beeld</button>
      <span class="akte-invoeg-sep"></span>
      <!-- Hier stonden alleen B en I, terwijl de kaartjes-editor al een volledige
           balk heeft: onderstrepen, doorhalen, markeren, kleuren en het oogje
           met het voorbeeld. Eén balk voor de hele app; een tweede kopie loopt
           vroeg of laat uit de pas. -->
      ${window._fmtToolbarHtml ? window._fmtToolbarHtml('akte-schrijf-ta') : `
        <button class="akte-invoeg-btn" title="Vet (Ctrl+B)" onclick="window._fmt('akte-schrijf-ta','**')"><b>B</b></button>
        <button class="akte-invoeg-btn" title="Cursief (Ctrl+I)" onclick="window._fmt('akte-schrijf-ta','*')"><i>I</i></button>`}
    </div>`;
}

function _teken() {
  const el = document.getElementById('akte-schrijf-overlay');
  if (!el) return;
  el.innerHTML = `
    <div class="akte-schrijf-kop">
      <span class="akte-schrijf-titel">${icon('feather')} ${esc(_titel || 'Akte schrijven')}</span>
      <span class="akte-schrijf-status" id="akte-schrijf-status">${_bewaard ? 'bewaard' : 'opslaan…'}</span>
      <div class="akte-schrijf-kop-acties">
        <!-- De knoppen zeggen nu wát ze doen. "Namen" draagt bovendien zijn
             eigen reden: het getal is het aantal genoemde namen zonder kaartje,
             dus je ziet zonder klikken of er werk ligt. -->
        <button class="dm-btn dm-btn-ghost dm-btn-sm" title="Welke genoemde namen hebben nog geen kaartje?"
          onclick="window.akteSchrijven.namen()">${icon('users')} Namen${
            _namenZonder ? ` <span class="akte-badge">${_namenZonder}</span>` : ''}</button>
        <button class="dm-btn dm-btn-ghost dm-btn-sm${_split ? ' is-actief' : ''}"
          title="Tekst links, het perkament rechts — schrijven en zien tegelijk"
          onclick="window.akteSchrijven.split()">${icon('columns-2')} Tekst en beeld</button>
        <button class="dm-btn dm-btn-ghost dm-btn-sm${_voorbeeld ? ' is-actief' : ''}"
          title="${_voorbeeld ? 'Terug naar schrijven' : 'De akte zoals je hem speelt — met knoppen die echt onthullen'}"
          onclick="window.akteSchrijven.voorbeeld()">${icon(_voorbeeld ? 'pencil' : 'play')} ${_voorbeeld ? 'Schrijven' : 'Spelen'}</button>
        <div class="akte-bestand-wrap">
          <button class="dm-btn dm-btn-ghost dm-btn-sm" title="Bestand: inlezen of meenemen"
            onclick="window.akteSchrijven.bestandMenu(event)">⋯</button>
          <div class="akte-bestand-menu hidden" id="akte-bestand-menu">
            <label class="akte-invoeg-item">
              ${icon('folder-open')} <span>Importeren…</span>
              <input type="file" accept=".md,text/markdown,text/plain" style="display:none"
                onchange="window.akteSchrijven.inlezen(this.files[0], this)">
            </label>
            <button class="akte-invoeg-item" onclick="window.akteSchrijven.exporteer()">
              ${icon('download')} <span>Exporteren</span></button>
          </div>
        </div>
        ${window._helpBtn?.('akte_schrijven') ?? ''}
        <button class="dm-btn dm-btn-ghost dm-btn-sm" title="Sluiten" onclick="window.akteSchrijven.sluit()">${icon('x')}</button>
      </div>
    </div>
    <div class="akte-schrijf-body">
      <aside class="akte-schrijf-secties">
        <div class="akte-schrijf-sectie-kop">Secties</div>
        <div id="akte-schrijf-secties"></div>
        <!-- Hier stond ook een **Rust**-knop, en die startte de échte party-rust:
             HP terug, slots terug, in een herberg geld afschrijven. Midden in
             een schrijfscherm, weken voor de sessie, naast een invoegknop die
             óók Rust heet — je denkt iets in je akte te zetten en je laat de
             party slapen. Voorbereiden en spelen zijn twee dingen: rust starten
             hoort in de regie-balk en het rustpaneel, waar je speelt.
             Sheets blijft: een blad afdrukken is voorbereiden, niet spelen. -->
        <div class="akte-schrijf-altijd">
          <div class="akte-schrijf-sectie-kop">Altijd bij de hand</div>
          <button class="akte-zijknop" onclick="window.dmPanel.sheetsPrint()"
            title="Character sheets van de party — printbaar blad per speler">${icon('scroll-text')} Sheets</button>
        </div>
      </aside>
      <div class="akte-schrijf-hoofd${_split && !_voorbeeld ? ' akte-schrijf-hoofd--split' : ''}">
        ${_voorbeeld ? '' : _invoegBalk()}
        <div class="akte-schrijf-panelen">
        <textarea class="akte-schrijf-ta${_voorbeeld ? ' hidden' : ''}" id="akte-schrijf-ta"
          spellcheck="true" placeholder="Schrijf hier het hoofdstuk.&#10;&#10;## Een sectie begint met twee hekjes&#10;&#10;Verwijs naar een kaartje met [[Naam]] — gebruik de knop, dan weet je zeker dat het bestaat.">${esc(_tekst)}</textarea>
        <div class="akte-schrijf-voorbeeld${_voorbeeld || _split ? '' : ' hidden'}" id="akte-schrijf-voorbeeld"></div>
        </div>
      </div>
    </div>`;
  const ta = _ta();
  if (ta) {
    ta.addEventListener('input', () => {
      _merkVuil();
      _tekenSecties();
      // Naast elkaar: het voorbeeld loopt mee, maar niet bij elke aanslag —
      // die kant rendert een heel hoofdstuk.
      if (_split) { clearTimeout(_splitTimer); _splitTimer = setTimeout(_tekenVoorbeeld, 400); }
    });
    // Meelopen: scrollen schuift het voorbeeld mee, en de cursor (klik, pijl,
    // typen) markeert waar je bent. `selectionchange` vangt die alle drie.
    ta.addEventListener('scroll', _syncVoorbeeld);
    document.addEventListener('selectionchange', () => {
      if (document.activeElement === ta) _merkCursor();
    });
    ta.addEventListener('keydown', (e) => {
      window._fmtKey?.(e, 'akte-schrijf-ta');
      // Alt + letter: invoegen zonder je handen van het toetsenbord te halen.
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^[a-z]$/i.test(e.key)) {
        const id = _INVOEG_OP_TOETS[e.key.toLowerCase()];
        if (id) { e.preventDefault(); window.akteSchrijven.invoegen(id); return; }
      }
      // Enter in een opsomming zet vanzelf het volgende streepje; op een lege
      // regel sluit hij de lijst af. Zo hoef je het teken maar één keer te typen.
      if (e.key === 'Enter' && !e.shiftKey) {
        const voor = ta.value.slice(0, ta.selectionStart);
        const regel = voor.slice(voor.lastIndexOf('\n') + 1);
        const m = regel.match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
        if (m) {
          e.preventDefault();
          // Een genummerde lijst telt door; een opsomming herhaalt zijn teken.
          const nr = /^\d/.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
          if (!m[3].trim()) {
            // Lege bullet: haal hem weg en eindig de lijst.
            const begin = voor.lastIndexOf('\n') + 1;
            ta.setRangeText('', begin, ta.selectionStart, 'end');
            ta.setRangeText('\n', ta.selectionStart, ta.selectionEnd, 'end');
          } else {
            ta.setRangeText(`\n${m[1]}${nr} `, ta.selectionStart, ta.selectionEnd, 'end');
          }
          _merkVuil();
        }
      }
    });
  }
  // En terug: een klik in het voorbeeld zet de cursor op diezelfde regel in de
  // tekst. Niet op een knop of een link — daar klik je ergens anders voor.
  const vb = document.getElementById('akte-schrijf-voorbeeld');
  if (vb && !_voorbeeld) {
    vb.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, select, textarea, audio')) return;
      const el = e.target.closest('[data-akteregel]');
      if (el) window.akteSchrijven.naarSectie(+el.dataset.akteregel);
    });
  }
  _tekenSecties();
  if (_voorbeeld || _split) _tekenVoorbeeld();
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
  if (ta) { ta.value = nieuw; }
  _tekst = nieuw;
  if (ta) { _merkVuil(); _tekenSecties(); if (_voorbeeld || _split) _tekenVoorbeeld(); }
  else {
    // In de lade is er geen tekstvak: meteen bewaren en de lade opnieuw laten
    // laden, zodat je ziet wat je veranderd hebt.
    api.saveAkteTekst(_ch, nieuw).then(() => window._ladeHerlaad?.()).catch(e => alert('Opslaan mislukt: ' + e.message));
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
  // De naam uit het zoekveld als nieuw kaartje. Hij komt daarna ook in de
  // tekst te staan, zodat je meteen verder kunt schrijven.
  nieuwUitZoek() {
    const naam = document.getElementById('akte-kies-zoek')?.value.trim();
    if (!naam) { document.getElementById('akte-kies-zoek')?.focus(); return; }
    window.app.closeModal();
    _voegIn(`[[${naam}]]`);
    this.maakPlaceholder(naam);
  },

  _pick(i) {
    const rij = this._rijen[i];
    window.app.closeModal();
    if (rij) this._opPick?.(rij);
  },

  naarSectie(regel) {
    const ta = _ta();
    if (!ta) return;
    const pos = ta.value.split('\n').slice(0, regel).join('\n').length + (regel ? 1 : 0);
    ta.focus();
    ta.setSelectionRange(pos, pos);
    // Waar die regel echt staat vraagt hij aan de spiegel: regel x regelhoogte
    // klopt niet zodra er een alinea omloopt, en in een hoofdstuk lopen ze
    // allemaal om.
    const tops = _regelTops();
    const rh = parseFloat(getComputedStyle(ta).lineHeight) || 20;
    ta.scrollTop = Math.max(0, (tops[regel] ?? regel * rh) - rh * 2);
    _merkCursor();
    _syncVoorbeeld();
  },

  // Eén ingang: de menu-items, de losse knoppen en de sneltoetsen komen hier
  // allemaal uit, zodat er maar één plek is die weet wat een soort invoegt.
  invoegen(id) {
    document.getElementById('akte-invoeg-menu')?.classList.add('hidden');
    if (id === 'kop')      return _voegIn('## ', { marker: true });
    if (id === 'kaartje')  return this.kaartje();
    if (id === 'beeld')    return this.afbeelding();
    if (id === 'lijst')    return _voegIn('- ', { marker: true });
    if (id === 'lijst-nr') return _voegIn('1. ', { marker: true });
    if (id === 'citaat')   return _voegIn('> ', { marker: true });
    if (id === 'breuk')    return _voegIn('---', { blok: true });
    if (id === 'tabel-md') return this.tabelMd();
    return this.blok(id);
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

  menu(ev) {
    const m = document.getElementById('akte-invoeg-menu');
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

  // Een markdown-tabel: kopregel, streepjesregel, één lege rij. De streepjes
  // zijn het enige wat je nooit uit je hoofd doet — vandaar een knop.
  tabelMd() {
    _voegIn('| Kop | Kop |\n| --- | --- |\n|  |  |', { blok: true });
  },

  kop() { this.invoegen('kop'); },

  async kaartje() {
    let rijen = [];
    try {
      const soorten = [
        ['personages', 'user'], ['locaties', 'map-pin'], ['organisaties', 'building'],
        ['voorwerpen', 'package'], ['documenten', 'scroll-text'],
      ];
      const lijsten = await Promise.all(soorten.map(([t]) => api.listEntities(t).catch(() => [])));
      lijsten.forEach((lijst, i) => {
        for (const e of (lijst || [])) rijen.push({ naam: e.name, icoon: soorten[i][1], bij: soorten[i][0] });
      });
      rijen.sort((a, b) => a.naam.localeCompare(b.naam));
    } catch { /* leeg */ }
    // Bestaat de naam nog niet? Typ hem in het zoekveld en maak hem hier aan;
    // dat scheelt een omweg langs de kaartjes-tab.
    _kiezer('Kaartje invoegen', rijen, (r) => _voegIn(`[[${r.naam}]]`), 'Nog geen kaartjes.', true);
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

  async blok(soort) {
    if (soort === 'voorlezen') return _voegIn(_blokTekst('voorlezen', '', 'Wat je voorleest…'), { blok: true });
    if (soort === 'dm')        return _voegIn(_blokTekst('dm', '', 'Alleen voor jou…'), { blok: true });
    if (soort === 'check')     return _voegIn(_blokTekst('check', 'DC 14 Perception'), { blok: true });
    if (soort === 'rust')      return _voegIn(_blokTekst('rust', 'lang · herberg'), { blok: true });
    if (soort === 'levelup')   return _voegIn(_blokTekst('levelup'), { blok: true });
    if (soort === 'muziek')    return _voegIn(_blokTekst('muziek', 'spotify:playlist:… of de naam van een nummer'), { blok: true });
    if (soort === 'brief')     return _voegIn(_blokTekst('brief', 'Onderwerp van de brief', 'Beste avonturiers,\n\n…'), { blok: true });
    if (soort === 'kamer') {
      const kaarten = await api.listDungeons().catch(() => []);
      const rijen = [];
      for (const k of (kaarten || [])) {
        rijen.push({ naam: k.name || 'Kaart', icoon: 'castle', kaart: k.name, kamer: '' });
        for (const r of (k.rooms || [])) if (r.name) rijen.push({ naam: `${k.name} · ${r.name}`, icoon: 'door-open', kaart: k.name, kamer: r.name });
      }
      return _kiezer('Kamer invoegen', rijen,
        (r) => _voegIn(_blokTekst('kamer', r.kamer ? `${r.kaart} · ${r.kamer}` : r.kaart), { blok: true }),
        'Nog geen dungeonkaarten.');
    }

    if (soort === 'gevecht') {
      const lijst = await api.listEncounters().catch(() => []);
      const rijen = (lijst?.encounters || lijst || []).map(e => ({ naam: e.name || e.naam || 'Gevecht', icoon: 'swords' }));
      return _kiezer('Gevecht invoegen', rijen, (r) => _voegIn(_blokTekst('gevecht', r.naam), { blok: true }),
        'Nog geen encounters. Maak er een in de Meesterkamer.');
    }
    if (soort === 'tabel') {
      const lijst = await api.listTables().catch(() => []);
      const rijen = (lijst?.tables || lijst || []).map(t => ({ naam: t.name || t.naam || 'Tabel', icoon: 'dice' }));
      return _kiezer('Tabel invoegen', rijen, (r) => _voegIn(_blokTekst('tabel', r.naam), { blok: true }),
        'Nog geen tabellen.');
    }
    if (soort === 'buit') {
      const lijst = await api.lootEvents().catch(() => []);
      const rijen = (lijst?.events || lijst || []).map(v => ({ naam: v.naam || v.name || 'Vondst', icoon: 'vault' }));
      return _kiezer('Vondst invoegen', rijen, (r) => _voegIn(_blokTekst('buit', r.naam), { blok: true }),
        'Nog geen vondsten in het Loot-tabblad.');
    }
    if (soort === 'kaart') {
      const lijst = await api.listDungeons().catch(() => []);
      const rijen = (lijst || []).map(d => ({ naam: d.name || 'Kaart', icoon: 'castle' }));
      return _kiezer('Dungeonkaart invoegen', rijen, (r) => _voegIn(_blokTekst('kaart', r.naam), { blok: true }),
        'Nog geen dungeonkaarten.');
    }
    if (soort === 'omgeving') {
      const cat = await api.omgevingPresets().catch(() => null);
      const rijen = (cat?.presets || []).filter(p => p.id !== 'eigen').map(p => ({ naam: p.label, icoon: p.icoon, id: p.id }));
      return _kiezer('Omgevingseffect invoegen', rijen, (r) => _voegIn(_blokTekst('omgeving', r.id), { blok: true }),
        'De catalogus kon niet geladen worden.');
    }
    if (soort === 'geluid') {
      const rijen = (await _mediaLaden()).filter(m => m.type === 'audio')
        .map(m => ({ naam: m.naam || m.id, icoon: 'volume-2' }));
      return _kiezer('Geluid invoegen', rijen, (r) => _voegIn(_blokTekst('geluid', r.naam), { blok: true }),
        'Nog geen geluiden in de bibliotheek.');
    }
    if (soort === 'quest') {
      const lijst = await api.listQuests(window._activeGroupId || null).catch(() => []);
      const rijen = (lijst || []).map(q => ({ naam: q.title || 'Missie', icoon: 'pin' }));
      // Zonder status erachter betekent het blok "Beschikbaar". Wil je er een
      // afronding van maken, dan zet je er ` · voltooid` achter — dat staat in
      // de hint en in het bijstelvenster.
      return _kiezer('Missie invoegen', rijen, (r) => _voegIn(_blokTekst('quest', r.naam), { blok: true }),
        'Nog geen missies op het bord.');
    }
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
        const ta = _ta();
        if (ta) ta.value = nieuw;
        _tekst = nieuw;
        _merkVuil();
        if (_voorbeeld) _tekenVoorbeeld();
      },
    });
  },

  // Welke [[namen]] hebben nog geen kaartje? Dezelfde vraag als in de
  // Aktes-tab, maar hier terwijl je schrijft — dan maak je het kaartje
  // meteen aan in plaats van het later terug te zoeken.
  async namen() {
    if (!_bewaard) await _bewaar();
    let namen = [];
    try { namen = (await api.akteNamen(_ch)).namen || []; } catch {}
    const zonder = namen.filter(n => !n.kaartje);
    window.app.openModal('Namen in deze akte', '', `
      <div class="dm-feature-section" style="margin:0">
        <p class="dm-hint">${namen.length} ${namen.length === 1 ? 'naam' : 'namen'} in de tekst, waarvan ${zonder.length} zonder kaartje.</p>
        <div class="pb-entity-list">
          ${namen.length ? namen.map(n => `
            <div class="pb-entity-item" style="cursor:default">
              <span class="pb-entity-icon">${icon(n.kaartje ? 'check-circle' : 'plus')}</span>
              <span class="pb-entity-name">${esc(n.naam)}
                <span class="dm-hint">· ${n.nieuw ? 'nieuw in deze akte' : 'komt terug'}</span></span>
              ${n.kaartje
                ? `<button class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._openDetail('${escArg(n.entityType)}','${escArg(n.entityId)}')">Openen</button>`
                : `<select class="dm-input dm-input-sm" onchange="window.akteSchrijven.maakKaartje('${escArg(n.naam)}', this.value)">
                     <option value="">Kaartje maken…</option>
                     <option value="personages">Personage</option>
                     <option value="locaties">Locatie</option>
                     <option value="organisaties">Organisatie</option>
                     <option value="voorwerpen">Voorwerp</option>
                     <option value="documenten">Document</option>
                   </select>`}
            </div>`).join('') : '<p class="dm-hint">Nog geen [[namen]] in de tekst.</p>'}
        </div>
      </div>`);
  },

  async maakKaartje(naam, type) {
    if (!type) return;
    // Ook de teller op de knop: die telde alleen na een opslagbeurt van de
    // tekst, dus hij bleef op "1" staan terwijl het venster "0 zonder kaartje"
    // zei.
    try { await api.createEntity(type, { name: naam, data: { concept: 'true' } }); this.namen(); _telNamen(); }
    catch (e) { alert('Aanmaken mislukt: ' + e.message); }
  },

  // Naast elkaar schrijven: links de tekst, rechts hetzelfde perkament dat je
  // straks speelt. Zo kijk je tijdens het schrijven naar de opmaak in plaats
  // van naar de tekens — zonder dat het tekstvak zijn ongedaan-maken verliest.
  split() {
    _split = !_split;
    if (_split) _voorbeeld = false;
    _tekst = _ta()?.value ?? _tekst;
    _teken();
  },

  voorbeeld() {
    _split = false;
    _voorbeeld = !_voorbeeld;
    if (_voorbeeld) _tekst = _ta()?.value ?? _tekst;
    _teken();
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
      if (_voorbeeld || _split) _tekenVoorbeeld();
      window._ladeHerlaad?.();
      _telNamen();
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
    const afzender = _afzenderUitBrief(tekst);
    if (!confirm(`"${onderwerp || 'Een brief'}"${afzender ? `, van ${afzender},` : ''} nu versturen naar de party?`)) return;
    const gid = window._activeGroupId;
    try {
      await api.sendPost({
        titel: onderwerp || 'Een brief', tekst, afzender, datum: '', thema: '',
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
    if (ta) { ta.value = tekst; }
    _tekst = tekst;
    if (invoer) invoer.value = '';
    _merkVuil();
    _tekenSecties();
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
    if (!_bewaard) await _bewaar();
    document.body.classList.remove('akte-schrijf-open');
    document.getElementById('akte-schrijf-overlay')?.remove();
    document.getElementById('akte-schrijf-spiegel')?.remove();
    _spiegelCache = { tekst: null, breedte: 0, tops: [] };
    _ch = null;
    window._logboekVerversen?.();
  },
};

// De lade tijdens het spelen werkt met dezelfde module: die moet weten welke
// akte er loopt, anders belandt een getoond beeld in de sessielog van niemand.
export function zetAkte(chapterKey, tekst) {
  _ch = chapterKey;
  _tekst = String(tekst || '');
  _mediaLaden();
}

// ── Openen ───────────────────────────────────────────────────────────────────
export async function openAkteSchrijven(chapterKey, titel) {
  if (!window.app?.isDM?.()) return;
  _ch = chapterKey;
  _titel = titel || chapterKey;
  _voorbeeld = false;
  _bewaard = true;
  // De tekst komt van de eigen route: `GET /meta` stuurt hem niet meer mee
  // (die ging naar élke ingelogde speler — zie docs/voorstel-akteregie.md).
  try {
    const regie = await api.akteRegie(chapterKey);
    _tekst = regie?.tekst || '';
  } catch {
    _tekst = window.app?.state?.meta?.hoofdstukken?.[chapterKey]?.tekst || '';
  }
  let el = document.getElementById('akte-schrijf-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'akte-schrijf-overlay';
    el.className = 'akte-schrijf-overlay';
    document.body.appendChild(el);
  }
  document.body.classList.add('akte-schrijf-open');
  await _mediaLaden();
  _namenZonder = null;
  _teken();
  _ta()?.focus();
  _telNamen();
}
