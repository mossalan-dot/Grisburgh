// Klassekrachten — het blok op het blad en het moment op tafel, voor elke
// klasse behalve de Barbarian (die heeft `rage.js`).
//
// Alles komt van de server (`GET /characters/:id/klassekracht`): welke
// bronnen, wat er over is, welke knoppen er zijn en waarom een knop grijs
// staat. Deze module tekent dat en vraagt alleen wat een kracht nodig heeft —
// een doelwit, een bedrag, een slot — in een klein paneel onder de knoppen.
//
// Het tafelscherm krijgt per klasse een eigen beweging (`THEMA`): stralen voor
// wie bidt, een tovercirkel voor wie studeert, snelheidslijnen voor een Fighter
// die een tweede actie pakt, inkt voor een Monk, stralen eldritch-licht voor
// een Warlock. Zelfde opbouw als de brul van de Barbarian, andere kleur.

import { api, KIJK_ID } from './api.js?v=336';
import { bestand } from './klankbord.js?v=1';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Een apostrof in een naam sluit de string in een `on…`-attribuut: de browser
// decodeert het attribuut eerst en voert dán de JS uit. Zelfde helper als in
// de andere modules.
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const ic = (n, o) => window.icon?.(n, o) || '';
const RUSTIG = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const mijnId = () => window.app?.state?.characterId || null;

// Per thema: twee kleuren, een deeltje uit de sprite en een figuur (CSS).
const THEMA = {
  barbarian: { a: '#ffc4a8', b: '#7a1a0e', deeltje: 'angry',          figuur: 'haal' },
  bard:      { a: '#e9b8ff', b: '#5a2a7a', deeltje: 'music',          figuur: 'golven' },
  cleric:    { a: '#fff2b8', b: '#8a6a10', deeltje: 'sparkle',        figuur: 'stralen' },
  druid:     { a: '#c8f0a0', b: '#1f4a1a', deeltje: 'leaf',           figuur: 'golven' },
  fighter:   { a: '#ffe0a8', b: '#5a3a14', deeltje: 'zap',            figuur: 'snelheid' },
  monk:      { a: '#f2ead8', b: '#14211f', deeltje: 'wind',           figuur: 'penseel' },
  paladin:   { a: '#fff6d0', b: '#7a5a10', deeltje: 'sparkle',        figuur: 'stralen' },
  ranger:    { a: '#e2f0b8', b: '#2a3a14', deeltje: 'leaf',           figuur: 'vizier' },
  rogue:     { a: '#d8dce8', b: '#0e0f16', deeltje: 'stiletto',       figuur: 'haal' },
  sorcerer:  { a: '#ffc89a', b: '#6a140a', deeltje: 'flame',          figuur: 'cirkel' },
  warlock:   { a: '#c8ffb0', b: '#1a0a2a', deeltje: 'eye',            figuur: 'bundels' },
  wizard:    { a: '#c8dcff', b: '#14205a', deeltje: 'sparkle',        figuur: 'cirkel' },
  artificer: { a: '#ffd8a0', b: '#3a2a14', deeltje: 'cog',            figuur: 'cirkel' },
};

// De elf omgevingen uit de Monster Manual. Bij Wild Shape kleurt de omgeving
// het moment op tafel: een ijsbeer brengt sneeuw mee, een haai water.
const OMGEVING = {
  arctic:     { label: 'Arctic',     icoon: 'snowflake', a: '#eaf6ff', b: '#21405e' },
  coastal:    { label: 'Coastal',    icoon: 'waves',     a: '#c6eef0', b: '#164a58' },
  desert:     { label: 'Desert',     icoon: 'sunset',    a: '#ffe0a0', b: '#7a4a14' },
  forest:     { label: 'Forest',     icoon: 'leaf',      a: '#c8f0a0', b: '#1f4a1a' },
  grassland:  { label: 'Grassland',  icoon: 'wheat',     a: '#f2eaa0', b: '#585818' },
  hill:       { label: 'Hill',       icoon: 'mountain',  a: '#dde6b4', b: '#48522c' },
  mountain:   { label: 'Mountain',   icoon: 'mountain',  a: '#e2e4ee', b: '#363a4c' },
  swamp:      { label: 'Swamp',      icoon: 'sprout',    a: '#bcd894', b: '#283a14' },
  underdark:  { label: 'Underdark',  icoon: 'gem',       a: '#d4b4ff', b: '#1a0a2e' },
  underwater: { label: 'Underwater', icoon: 'fish',      a: '#a6dcff', b: '#0a2a4c' },
  urban:      { label: 'Urban',      icoon: 'castle',    a: '#e4d4bc', b: '#3a2a1a' },
};

// ── De klassespellen komen pas als je ze nodig hebt ─────────────────────────
// Dertien spellen, en een personage speelt er een of twee. Een gewone `import`
// bovenaan haalt ze alle dertien op vóórdat de app begint; `import(…)` is een
// functie die het bestand pas ophaalt als je hem aanroept. Tot dan zijn deze
// namen leeg, dus wie er een gebruikt gaat eerst langs `laad()`.
let veldboek, contract, werkbank, medaillekast, liedboek, inktrol, schaduwpad, jacht, klok, lettertjes, rots, oerbron, eed;
let afdruk, patronVan, zegel, medaille, blauwdrukSvg, rang, zetVerf;
const _patron = () => import('./patron.js?v=3').then(m => { ({ patronVan, zegel } = m); });
const _druk = () => import('./blauwdruk.js?v=5').then(m => { ({ blauwdrukSvg, rang, zetVerf } = m); });
const SPEL = {
  veldboek:     () => Promise.all([import('./veldboek.js?v=13'), import('./sporen.js?v=5')]).then(([m, s]) => { veldboek = m; afdruk = s.afdruk; veldboek.zetOmgeving(OMGEVING); }),
  contract:     () => Promise.all([import('./contract.js?v=7').then(m => { contract = m; }), _patron()]),
  lettertjes:   () => Promise.all([import('./lettertjes.js?v=5').then(m => { lettertjes = m; }), _patron()]),
  werkbank:     () => Promise.all([import('./werkbank.js?v=12').then(m => { werkbank = m; }), _druk()]),
  medaillekast: () => Promise.all([import('./medaillekast.js?v=19').then(m => { medaillekast = m; }), import('./medaille.js?v=5').then(m => { medaille = m.medaille; }), _druk()]),
  liedboek:     () => import('./liedboek.js?v=8').then(m => { liedboek = m; }),
  inktrol:      () => import('./inktrol.js?v=6').then(m => { inktrol = m; }),
  schaduwpad:   () => import('./schaduwpad.js?v=6').then(m => { schaduwpad = m; }),
  jacht:        () => import('./jacht.js?v=8').then(m => { jacht = m; }),
  klok:         () => import('./klok.js?v=9').then(m => { klok = m; }),
  rots:         () => import('./rots.js?v=5').then(m => { rots = m; }),
  oerbron:      () => import('./oerbron.js?v=7').then(m => { oerbron = m; }),
  eed:          () => import('./eed.js?v=7').then(m => { eed = m; }),
};
const _geladen = {};
/** Haal deze spellen op. Eén keer: een tweede aanroep krijgt dezelfde belofte. Mislukt het, dan mag het opnieuw. */
const laad = (...namen) => Promise.all(namen.map(n => (_geladen[n] ||= SPEL[n]().catch(e => { delete _geladen[n]; throw e; }))));

/** Welke spellen het blad van dit personage tekent. */
function _spellenVan(stand) {
  const uit = new Set();
  for (const k of stand.klassen) {
    if (k.wildshape) uit.add('veldboek');
    if (k.pact) uit.add('contract');
    if (k.lettertjes) uit.add('lettertjes');
    if (k.rots) uit.add('rots');
    for (const n of ['liedboek', 'werkbank', 'jacht', 'klok', 'oerbron', 'eed']) if (k[n]) uit.add(n);
    if (k.acties.some(a => a.inkt)) uit.add('inktrol');
    if (k.acties.some(a => a.sluip)) uit.add('schaduwpad');
  }
  if (stand.medailles) uit.add('medaillekast');
  return [...uit];
}
// En welk spel een bericht op het tafelscherm speelt.
const VAN_BERICHT = { vorm: 'veldboek', blauwdruk: 'werkbank', medaille: 'medaillekast', lied: 'liedboek', sluip: 'schaduwpad', jacht: 'jacht', rots: 'rots', contract: 'lettertjes', klok: 'klok', oer: 'oerbron', eed: 'eed', inkt: 'inktrol' };
const _spelVan = (d) => VAN_BERICHT[Object.keys(VAN_BERICHT).find(x => d[x])];

// ── Het blok ─────────────────────────────────────────────────────────────────

let _stand = null;
let _open = null;          // welke actie heeft haar paneel open: 'klasse.actie'
let _bezig = false;
let _eigenKlik = 0;

function _tekens(b) {
  // Tot tien zie je ze als tekens; een voorraad als Lay on Hands (50 HP) of
  // Focus Points op level 20 is een balk met een getal.
  if (b.max <= 10) {
    return `<div class="kk-tekens">${Array.from({ length: b.max }, (_, i) =>
      `<span class="kk-teken${i < b.over ? ' is-over' : ''}"></span>`).join('')}</div>`;
  }
  return `<div class="kk-balk"><span style="width:${Math.round((b.over / b.max) * 100)}%"></span></div>`;
}

const _herstelTekst = (k) => ({ alles: 'Short Rest: alles terug', een: 'Short Rest: één terug' }[k] || 'Long Rest');

// ── De gedaante op je blad ──────────────────────────────────────────────────
// **Zolang je iets anders bent, staat dat boven je blad.** Wild Shape zette
// alleen een conditie op je token en onthield welk beest het was; je AC, je
// snelheid, je maat en je STR/DEX/CON bleven die van de Druid, en aan tafel
// moest je het statblok er los bij zoeken.
//
// Bewust **naast** je eigen waarden en niet eroverheen. Drie redenen: je HP
// blijft in 2024 van jou (daar valt dus niets te wisselen), op datzelfde blad
// bewerkt de DM — en een vergeten "beëindigen" mag geen Druid met de kracht
// van een beer achterlaten. De strook verdwijnt zodra de gedaante eindigt; er
// is niets om terug te zetten.
function _gedaanteHtml(g, eigen, w) {
  return `
    <div class="player-dash-section gedaante-blok">
      <div class="player-dash-section-title"><span class="kk-vorm-beeld">${afdruk(g.naam, g.speed)}${g.beeldId ? `<img src="${api.thumbUrl(g.beeldId)}" alt="" onerror="this.remove()"${g.focus ? ` style="object-position:${esc(g.focus)}"` : ''}>` : ''}</span> Je bent een ${esc(g.naam)}
        <span class="pds-kop-knoppen">
          <button class="kk-mini gedaante-einde" data-kk-einde="druid.wildshape">${ic('x')} Terug</button>
          ${window._helpBtn?.('gedaante') || ''}
        </span></div>
      ${veldboek.watVanWieHtml(veldboek.waarden(g, g, eigen, w), g.naam)}
      <div class="gedaante-regel"><b>Size</b> ${esc(g.size)}${String(g.speed).includes(',') ? ` &nbsp; <b>Speed</b> ${esc(g.speed)}` : ''}</div>
      ${g.senses ? `<div class="gedaante-regel"><b>Senses</b> ${esc(g.senses)}</div>` : ''}
      ${g.skills ? `<div class="gedaante-regel"><b>Skills</b> ${esc(g.skills)}</div>` : ''}
      ${g.aanvallen?.length ? `<div class="gedaante-regel"><b>Aanvallen</b> ${esc(g.aanvallen.join(', '))}</div>` : ''}
      <button type="button" class="vd-vorm gedaante-naar"
        onclick="window.bestiarium?.openOpNaam?.('${escArg(g.naam)}')">
        ${ic('book-open')} Het hele statblok</button>
    </div>`;
}

// Jouw eigen getallen, kaal. Ze komen van het blad dat al geladen is; je HP van
// de server, want die staat in een gevecht op je token.
function _eigenWaarden() {
  const p = window._lastPlayerProfile || {};
  return { hp: _stand?.persoon?.hp, int: p.int, wis: p.wis, cha: p.cha };
}

function _gedaanteBlok() {
  const el = document.getElementById('gedaante-blok');
  if (!el) return;
  const g = (_stand?.klassen || []).flatMap(k => k.actief || []).map(a => a.gedaante).find(Boolean);
  el.innerHTML = g ? _gedaanteHtml(g, _eigenWaarden(), _wildshape()?.wildshape) : '';
  // Deze strook staat buiten het krachtblok, dus `_binden` komt hier niet: de
  // knop Terug deed daardoor niets.
  el.querySelector('.gedaante-einde')?.addEventListener('click', () =>
    _mensWorden(window._lastCharId).catch(e => window._showToast?.(e?.message || 'Dat lukte niet')));
}

function _klasseHtml(k) {
  return `
    <div class="kk-klasse" data-thema="${esc(k.thema)}">
      ${k.bronnen.map(b => `
        <div class="kk-bron">
          <div class="kk-bron-kop"><span>${esc(b.label)}</span>
            <span class="kk-bron-getal">${b.over}${b.eenheid ? ' ' + esc(b.eenheid) : ''} <i>/ ${b.max}</i></span></div>
          ${_tekens(b)}
          <div class="kk-bron-herstel">${_herstelTekst(b.kort)}</div>
        </div>`).join('')}
      ${k.info.length ? `<div class="kk-info">${k.info.map(t => `<span class="kk-chip">${esc(t)}</span>`).join('')}</div>` : ''}
      ${k.wildshape ? _vormenHtml(k.wildshape) : ''}
      ${k.pact ? _pactHtml(k.pact) : ''}
      ${k.lettertjes?.gunsten.length ? _gunstHtml(k) : ''}
      ${k.liedboek ? _liedHtml(k.liedboek) : ''}
      ${k.werkbank ? _werkbankHtml(k.werkbank) : ''}
      ${k.acties.some(a => a.inkt) ? _inktHtml(k.acties.filter(a => a.inkt)) : ''}
      ${k.acties.filter(a => a.sluip).map(_sluipHtml).join('')}
      ${k.jacht ? _jachtHtml(k.jacht) : ''}
      ${k.klok ? _klokHtml(k) : ''}
      ${k.rots ? _rotsHtml(k) : ''}
      ${k.oerbron ? _oerHtml(k.oerbron) : ''}
      ${k.eed ? _eedHtml(k) : ''}
      ${k.actief.map(a => `
        <div class="kk-actief">
          <div class="kk-actief-kop">${ic(a.icoon)} <b>${esc(a.label)}</b>${a.tekst ? ` — ${esc(a.tekst)}` : ''}${a.doelNaam && a.doelNaam !== a.tekst ? ` <span>op ${esc(a.doelNaam)}</span>` : ''}
            <button class="kk-mini" data-kk-einde="${esc(k.id)}.${esc(a.actie)}">${ic('x')} Beëindigen</button></div>
          ${a.effecten.length ? `<ul>${a.effecten.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
        </div>`).join('')}
      ${_actiesHtml(k, k.acties.filter(a => !a.sub && !a.vormen && !a.lied && !a.inkt && !a.sluip && !a.jacht && !a.klok && !a.contract && !a.rots && !a.oer && !a.eed))}
      ${k.sub && k.acties.some(a => a.sub && !a.klok && !a.contract && !a.rots && !a.oer && !a.eed) ? `<div class="kk-sub-kop">${esc(k.sub)}</div>${_actiesHtml(k, k.acties.filter(a => a.sub && !a.klok && !a.contract && !a.rots && !a.oer && !a.eed))}` : ''}
      <div class="kk-paneel-plek" data-kk-paneel="${esc(k.id)}"></div>
      ${_klankenHtml(k)}
    </div>`;
}

function _actiesHtml(k, lijst) {
  if (!lijst.length) return '';
  return `
      <div class="kk-acties">
        ${lijst.map(a => `
          <button class="kk-actie${_open === `${k.id}.${a.id}` ? ' is-open' : ''}" data-kk="${esc(k.id)}.${esc(a.id)}"
            ${a.beschikbaar ? '' : 'disabled'} title="${esc(a.beschikbaar ? (a.regel || a.label) : a.waarom)}">
            <span class="kk-actie-icoon">${ic(a.icoon)}</span>
            <span class="kk-actie-label">${esc(a.label)}</span>
            ${a.kost ? `<span class="kk-actie-kost">${a.kost}</span>` : ''}
            ${a.formule ? `<span class="kk-actie-formule">${esc(a.formule)}</span>` : ''}
          </button>`).join('')}
      </div>`;
}


// Bekende gedaantes: een rijtje gezichten dat het veldboek opent op die
// bladzijde. Kiezen, wisselen en veranderen gebeurt allemaal daar.
function _vormenHtml(w) {
  return `
    <div class="kk-vormen">
      <div class="kk-bron-kop"><span>Bekende gedaantes</span>
        <span class="kk-bron-getal">${w.vormen.length} <i>/ ${w.bekend}</i></span></div>
      <div class="kk-vormen-lijst">${w.vormen.map(b => `<button type="button" class="kk-vorm" data-kk-boek="${esc(b.naam)}" title="${esc(b.naam)}">
        <span class="kk-vorm-beeld">${afdruk(b.naam, b.speed)}${b.beeldId ? `<img src="${api.thumbUrl(b.beeldId)}" alt="" onerror="this.remove()"${b.focus ? ` style="object-position:${esc(b.focus)}"` : ''}>` : ''}</span>
        <b>${esc(b.naam)}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek" data-kk-boek="">${ic('book-open')} Veldboek<span>${w.vormen.length ? 'Verander, of leer een andere gedaante' : 'Kies je eerste gedaantes'}</span></button>
    </div>`;
}

// De invocations van een Warlock, en de weg naar het contract.
function _pactHtml(q) {
  const p = patronVan(q.patron);
  return `
    <div class="kk-vormen">
      <div class="kk-bron-kop"><span>Eldritch Invocations</span>
        <span class="kk-bron-getal">${q.gekozen.length} <i>/ ${q.bekend}</i></span></div>
      <div class="kk-pact-lijst">${q.gekozen.map(g => `<button type="button" class="kk-chip" data-kk-pact="${esc(g.naam)}">${esc(g.naam)}${g.keuze ? ` <i>${esc(g.keuze)}</i>` : ''}</button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--pact" data-kk-pact="">${zegel(p)} Het Pact<span>${p.naam ? `met de ${esc(p.naam)}` : 'Kies je invocations'}</span></button>
    </div>`;
}
// Wat je patron je geeft vraag je op papier, in de kleine lettertjes.
function _gunstHtml(k) {
  const lijst = k.acties.filter(a => a.contract);
  return `<div class="kk-vormen">
      <div class="kk-pact-lijst">${lijst.map(a => `<button type="button" class="kk-chip" data-kk-gunst="${esc(a.id)}"${a.beschikbaar ? '' : ` title="${esc(a.waarom)}"`}>${esc(a.label)}${a.beschikbaar ? '' : ' <i>op</i>'}</button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--lettertjes" data-kk-gunst="">${ic('feather')} De kleine lettertjes<span>Vraag iets</span></button></div>`;
}
function _pactOpen(naar, kijk) {
  contract.openen({ id: kijk ? KIJK_ID : window._lastCharId, naar, kijk: !!kijk, kracht: () => kijk || _stand,
    naam: () => (kijk || _stand)?.persoon?.naam || '', ververs: () => { if (!kijk) krachtBlok(); } });
}

// Voor wie een Bard speelt: een tik op een gezicht legt meteen zijn lied klaar.
function _liedHtml(q) {
  return `
    <div class="kk-vormen">
      <div class="kk-vormen-lijst">${q.liederen.map(l => `<button type="button" class="kk-vorm" data-kk-lied="${esc(l.id)}" title="${esc(l.titel)}">
        <span class="kk-vorm-beeld">${liedboek.portret(l)}</span><b>${esc(l.naam)}${l.heeft ? ` · ${l.heeft}` : ''}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--lied" data-kk-lied="">${ic('music')} Het liedboek<span>Geef een ${esc(q.die)}</span></button>
    </div>`;
}
// De technieken van een Monk: een tik legt die techniek op het papier.
function _inktHtml(lijst) {
  return `
    <div class="kk-vormen">
      <div class="kk-inkt-lijst">${lijst.map(a => `<button type="button" class="kk-inkt${a.beschikbaar ? '' : ' is-op'}" data-kk-inkt="${esc(a.id)}" title="${esc(a.beschikbaar ? a.regel || a.label : a.waarom)}">${inktrol.teken(a.id, a.inkt.slagen)}<b>${esc(a.inkt.eigen || a.label)}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--inkt" data-kk-inkt="">${inktrol.teken('metabolism')} De inktrol<span>Schilder een techniek</span></button>
    </div>`;
}
// Hunter's Mark: zoeken wie je markeert, en daarna elke treffer.
function _jachtHtml(j) {
  return `
    <div class="kk-vormen"><button type="button" class="kk-boek kk-boek--jacht" data-kk-jacht>${jacht.zegel()} De jacht<span>${j.prooi ? `${esc(j.prooi.naam || 'Je prooi')}${j.prooi.gevallen ? ' is gevallen' : ` · ${j.dobbel} Force`}` : "Hunter's Mark"}</span></button></div>`;
}
// Alles wat een Cleric met Channel Divinity doet luidt hij in de klokkentoren.
function _klokHtml(k) {
  const lijst = k.acties.filter(a => a.klok && a.id !== 'spark-dmg');
  return `
    <div class="kk-vormen">
      <div class="kk-pact-lijst">${lijst.map(a => `<button type="button" class="kk-chip" data-kk-klok="${a.id === 'spark-heal' ? 'spark' : esc(a.id)}">${a.id === 'spark-heal' ? 'Divine Spark' : esc(a.label)}</button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--klok" data-kk-klok="">${klok.zegel()} De klokkentoren<span>Luiden</span></button></div>`;
}
// Wat een Barbarian bovenop zijn Rage kan. De wand zelf opent met de grote Rage-knop.
function _rotsHtml(k) {
  const lijst = k.acties.filter(a => a.rots); if (!lijst.length) return '';
  return `
    <div class="kk-vormen"><div class="kk-pact-lijst">${lijst.map(a => `<button type="button" class="kk-chip" data-kk-rots="${esc(a.id)}">${esc(a.label)}</button>`).join('')}</div></div>`;
}
// De Sneak Attack van een Rogue: sluipen, of meteen toeslaan.
function _sluipHtml(a) {
  return `
    <div class="kk-vormen"><button type="button" class="kk-boek kk-boek--sluip" data-kk-sluip>${schaduwpad.zegel()} Het schaduwpad<span>${esc(a.label)} ${a.sluip.dobbels}d6</span></button></div>`;
}
// De Metamagic die een Sorcerer kent: een tik legt dat gebaar klaar in de Bron.
function _oerHtml(q) {
  return `
    <div class="kk-vormen">
      <div class="kk-oer-lijst">${q.opties.filter(x => q.kent.includes(x.naam)).map(x => `<button type="button" class="kk-oer" data-kk-oer="${esc(x.id)}">${oerbron.teken(x.id)}<b>${esc(x.naam)}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--oer" data-kk-oer="">${oerbron.teken('bron')} De Bron<span>${q.kent.length ? 'Vervorm je spreuken' : 'Kies je Metamagic'}</span></button>
    </div>`;
}
// Wat een Paladin kan: een tik opent zijn raam op die plek.
function _eedHtml(k) {
  const acties = k.acties.filter(a => a.eed && a.id !== 'smite-gratis').sort((a, b) => (b.id === 'smite') - (a.id === 'smite'));
  return `
    <div class="kk-vormen">
      <div class="kk-oer-lijst kk-eed-lijst">${acties.map(a => `<button type="button" class="kk-oer" data-kk-eed="${esc(a.id)}">${eed.teken(a.id)}<b>${esc(a.label)}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--eed" data-kk-eed="">${eed.teken('eed')} De Eed<span>${esc(k.eed.woorden || k.sub || 'Je raam')}</span></button>
    </div>`;
}
// Wat een Artificer gebouwd heeft, en de weg naar zijn tekentafel.
function _werkbankHtml(q) {
  zetVerf();
  return `
    <div class="kk-vormen">
      <div class="kk-bron-kop"><span>Magic Items</span>
        <span class="kk-bron-getal">${q.gebouwd.length} <i>/ ${q.max}</i></span></div>
      <div class="kk-vormen-lijst">${(q.eigen?.staand || []).map((s, i) => `<button type="button" class="kk-vorm" data-kk-werkbank="~${i}" title="${esc(q.eigen.naam)}">
        <span class="kk-vorm-beeld kk-vorm-beeld--druk">${blauwdrukSvg(s.tekening, { kaal: true, af: true })}</span><b>${esc(q.eigen.vast ? `${s.vormNaam} Armor` : q.eigen.naam)}</b></button>`).join('')}${q.gebouwd.map(b => `<button type="button" class="kk-vorm" data-kk-werkbank="${esc(b.plan)}" title="${esc(b.naam)}">
        <span class="kk-vorm-beeld kk-vorm-beeld--druk">${blauwdrukSvg(b.tekening, { kaal: true, af: true, rang: rang(b.rariteit) })}</span><b>${esc(b.naam)}</b></button>`).join('')}</div>
      <button type="button" class="kk-boek kk-boek--werkbank" data-kk-werkbank="">${ic('hammer')} De werkbank<span>${q.plannen.length ? `${q.plannen.length} plannen` : 'Kies je eerste plannen'}</span></button>
    </div>`;
}
// Weapon Mastery: de medailles die je draagt, en de weg naar de kast.
function _medaillesHtml(q) {
  zetVerf(); const open = q.max - q.wapens.length;
  return `
    <div class="player-dash-section kk-blok kk-medailles">
      <div class="player-dash-section-title">${ic('award')} Weapon Mastery</div>
      ${q.wapens.length ? `<div class="kk-medailles-rij">${q.wapens.map(w => `<button type="button" class="kk-medaille" data-kk-medaille="${esc(w.naam)}">
        ${medaille({ mastery: w.mastery, wapen: w.naam, soort: w.soort })}<span><b>${esc(w.naam)}</b>${esc(w.mastery)}</span></button>`).join('')}</div>` : ''}
      <button type="button" class="kk-boek kk-boek--medailles" data-kk-medaille="">${ic('award')} De medaillekast<span>${open > 0 ? (open === 1 ? 'Nog 1 wapen te kiezen' : `Nog ${open} wapens te kiezen`) : `${q.wapens.length} wapens`}</span></button>
    </div>`;
}
function _werkbankOpen(naar, kijk) {
  werkbank.openen({ id: kijk ? KIJK_ID : window._lastCharId, naar, kijk: !!kijk, kracht: () => kijk || _stand,
    ververs: () => { if (!kijk) krachtBlok(); }, eigenKlik: () => { _eigenKlik = Date.now(); } });
}

const _wildshape = () => _stand?.klassen.find(k => k.wildshape);
function _boekOpen(naam, kijk) {
  const id = kijk ? KIJK_ID : window._lastCharId;
  veldboek.openen({ id, naam, kijk: !!kijk, omgeving: OMGEVING, kracht: () => kijk || _stand, eigen: _eigenWaarden, mens: _ik,
    ververs: () => { if (!kijk) krachtBlok(); }, mensWorden: () => _mensWorden(id), eigenKlik: () => { _eigenKlik = Date.now(); } });
}
// Wie er verandert: het portret van het blad dat openstaat, ook bij de DM.
const _ik = () => ({ thumb: _stand?.persoon?.thumb || window._lastCharId, focus: _stand?.persoon?.focus || '', naam: _stand?.persoon?.naam || '' });
async function _mensWorden(id) {
  const a = _wildshape()?.actief.find(x => x.gedaante), mens = _ik();
  _eigenKlik = Date.now();
  await api.post(`/characters/${id}/klassekracht/einde`, { klasse: 'druid', actie: 'wildshape' });
  await krachtBlok();
  if (a) veldboek.wisselMoment({ mens, beest: a.gedaante, omgeving: a.omgeving, terug: true, pad: _stand?.klassen.find(k => k.id === 'druid')?.pad });
}

// Welke emote er bij een kracht klinkt. Alleen als je emotes hebt; anders
// bestaat dit stuk niet.
function _klankenHtml(k) {
  if (!_stand?.emotes?.length) return '';
  const rijen = k.acties.map(a => {
    const sleutel = `${k.id}.${a.id}`;
    const nu = _stand.klank?.[sleutel] || '';
    return `<label class="kk-klank"><span>${ic(a.icoon)} ${esc(a.label)}</span>
      <select data-kk-klank="${esc(sleutel)}">
        <option value="">Geen</option>
        ${_stand.emotes.map(e => `<option value="${esc(e.id)}"${e.id === nu ? ' selected' : ''}>${esc(e.label)}</option>`).join('')}
      </select></label>`;
  }).join('');
  return `<details class="kk-klanken"><summary>${ic('volume-2')} Klanken</summary>${rijen}</details>`;
}

function _paneelHtml(k, a) {
  const s = _stand;
  const velden = [];
  if (a.doel === 'bondgenoot') {
    const lijst = s.party.filter(p => a.soort !== 'inspiratie' || p.id !== window._lastCharId);
    velden.push(`<label>Op wie<select data-v="doel">${lijst.map(p =>
      `<option value="${esc(p.id)}"${p.id === window._lastCharId ? ' selected' : ''}>${esc(p.naam)}</option>`).join('')}</select></label>`);
  }
  if (a.doel === 'vijand') {
    velden.push(s.vijanden.length
      ? `<label>Doelwit<select data-v="doel">${s.vijanden.map(v => `<option value="${esc(v.id)}">${esc(v.naam)}</option>`).join('')}</select></label>`
      : `<label>Doelwit<input data-v="tekst" maxlength="60" placeholder="Naam"></label>`);
  }
  if (a.tekst) velden.push(`<label>${esc(a.tekst)}<input data-v="tekst" maxlength="60"></label>`);
  if (a.bedrag) {
    const b = k.bronnen.find(x => x.key === a.bron);
    velden.push(`<label>Hoeveel ${esc(b?.eenheid || '')}<input type="number" data-v="bedrag" min="1" max="${b?.over || 1}" value="${Math.min(5, b?.over || 1)}"></label>`);
  }
  if (a.dobbels) {
    velden.push(`<label>Hoeveel ${esc(a.dobbels.die)}<input type="number" data-v="bedrag" min="1" max="${a.dobbels.max}" value="1"></label>`);
  }
  if (a.limiet) {
    velden.push(`<label>Hoeveel HP<input type="number" data-v="bedrag" min="1" max="${a.limiet}" value="${a.limiet}"></label>`);
  }
  if (a.bedragVerbruik) {
    const b = k.bronnen.find(x => x.key === a.bron);
    velden.push(`<label>Hoeveel ${esc(b?.eenheid || '')}<input type="number" data-v="bedrag" min="1" max="${b?.over || 1}" value="${Math.min(5, b?.over || 1)}"></label>`);
  }
  if (a.opties && a.soort === 'portent-gebruik') {
    velden.push(`<div class="kk-keus-kop">Welke worp</div><div class="kk-omgevingen">${a.opties.map((o, i) => `
      <label class="kk-omg kk-portent"><input type="radio" name="kk-portent" data-v-radio="keuze" value="${esc(o)}"${i === 0 ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div>`);
  } else if (a.opties) {
    velden.push(`<label>Welke<select data-v="keuze">${a.opties.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></label>`);
  }
  if (a.keuze) {
    const over = k.bronnen.find(x => x.key === a.bron)?.over || 0;
    velden.push(`<label>Welke<select data-v="keuze">${Object.entries(a.keuze).map(([n, c]) =>
      `<option value="${esc(n)}"${c > over && a.soort !== 'bijvullen' ? ' disabled' : ''}>${esc(n)} (${a.soort === 'bijvullen' ? '+' : ''}${c})</option>`).join('')}</select></label>`);
  }
  const slotOpties = (filter) => Object.entries(s.slots).filter(filter).map(([n]) => `<option value="${n}">Niveau ${n}</option>`).join('');
  if (a.slot || a.soort === 'slot-smelten') {
    const o = slotOpties(([, v]) => v.max - v.used > 0);
    velden.push(o ? `<label>Spell slot<select data-v="slot">${o}</select></label>` : '<p class="kk-leeg">Geen slot over.</p>');
  }
  if (a.soort === 'slot-maken') {
    const over = k.bronnen.find(x => x.key === a.bron)?.over || 0;
    const o = Object.entries(s.slots).filter(([n, v]) => v.used > 0 && a.kosten[n] && a.kosten[n] <= over)
      .map(([n]) => `<option value="${n}">Niveau ${n} — ${a.kosten[n]} punten</option>`).join('');
    velden.push(o ? `<label>Welk slot<select data-v="slot">${o}</select></label>` : '<p class="kk-leeg">Geen verbruikte slot die je kunt betalen.</p>');
  }
  if (a.soort === 'slots' && a.budget) {
    const rijen = Object.entries(s.slots).filter(([n, v]) => v.used > 0 && +n <= a.maxNiveau);
    velden.push(rijen.length ? `
      <div class="kk-slotkeus" data-budget="${a.budget}">
        <div class="kk-slotkeus-kop">Kies samen hooguit ${a.budget} niveaus <span data-som>0 / ${a.budget}</span></div>
        ${rijen.map(([n, v]) => `
          <div class="kk-slotrij" data-niveau="${n}" data-max="${v.used}">
            <span>Niveau ${n}</span>
            <button type="button" data-stap="-1">−</button><b data-aantal>0</b><button type="button" data-stap="1">+</button>
            <i>${v.used} verbruikt</i>
          </div>`).join('')}
      </div>` : '<p class="kk-leeg">Je hebt geen verbruikte slots die je terug kunt halen.</p>');
  }
  return `
    <div class="kk-paneel">
      <div class="kk-paneel-kop">${ic(a.icoon)} ${esc(a.label)}${a.regel ? `<span>${esc(a.regel)}</span>` : ''}</div>
      <div class="kk-velden">${velden.join('')}</div>
      <div class="kk-paneel-knoppen">
        <button class="kk-mini kk-mini--goud" data-kk-doe="${esc(k.id)}.${esc(a.id)}">${ic('check')} Doen</button>
        <button class="kk-mini" data-kk-dicht>Annuleren</button>
      </div>
    </div>`;
}

const _heeftPaneel = (a) => a.doel === 'bondgenoot' || a.doel === 'vijand' || a.tekst || a.bedrag || a.keuze
  || a.opties || a.dobbels || a.limiet || a.bedragVerbruik
  || a.slot || a.soort === 'slot-maken' || a.soort === 'slot-smelten' || (a.soort === 'slots' && a.budget);

async function krachtBlok() {
  const el = document.getElementById('kracht-blok');
  const id = window._lastCharId;
  if (!el || !id) return;
  let stand = null;
  try { stand = (await api.get(`/characters/${id}/klassekracht`))?.kracht; } catch { /* geen blok */ }
  // Eerst de spellen, dan pas de stand: wie intussen iets tekent, doet dat nog met de vorige.
  if (stand) {
    try { await laad(..._spellenVan(stand)); }
    catch { window._showToast?.('Je klassekrachten laden niet. Ververs de pagina.'); return; }
    if (window._lastCharId !== id) return;
  }
  _stand = stand;
  // Geen klassekracht en geen inspiratie gekregen: dan bestaat dit blok niet.
  if (!_stand) { el.innerHTML = ''; deurenOver(); return; }
  const titel = _stand.klassen.map(k => k.sub ? `${k.naam} · ${k.sub}` : k.naam).join(' — ');
  el.innerHTML = `
    ${_stand.ontvangen ? `
      <div class="kk-ontvangen" data-thema="bard">
        <span class="kk-ontvangen-die">${esc(_stand.ontvangen.die)}</span>
        <span class="kk-ontvangen-tekst"><b>Bardic Inspiration</b> van ${esc(_stand.ontvangen.vanNaam)}</span>
        <button class="kk-mini kk-mini--goud" data-kk-inspiratie>${ic('dices')} Gebruiken</button>
      </div>` : ''}
    ${_stand.klassen.length ? `
      <div class="player-dash-section kk-blok" data-thema="${esc(_stand.klassen[0].thema)}">
        <div class="player-dash-section-title">${ic(_stand.klassen[0].icoon)} ${esc(titel)}</div>
        ${_stand.klassen.map(_klasseHtml).join('')}
      </div>` : ''}
    ${_stand.medailles ? _medaillesHtml(_stand.medailles) : ''}`;

  _gedaanteBlok();
  for (const spel of [veldboek, contract, lettertjes, werkbank, medaillekast, liedboek, inktrol, schaduwpad, jacht, klok, rots, oerbron, eed]) spel?.bijgewerkt();

  if (_open) {
    const [kid, aid] = _open.split('.');
    const k = _stand.klassen.find(x => x.id === kid);
    const a = k?.acties.find(x => x.id === aid);
    const plek = el.querySelector(`[data-kk-paneel="${kid}"]`);
    if (k && a && a.beschikbaar && plek) { plek.innerHTML = _paneelHtml(k, a); _slotkeusBinden(plek); }
    else _open = null;
  }
  if (_klankenOpen) el.querySelectorAll('.kk-klanken').forEach(d => { d.open = true; });
  el.querySelectorAll('.kk-klanken').forEach(d => d.addEventListener('toggle', () => { _klankenOpen = d.open; }));
  _binden(el, id);
  deurenOver();
  window._beurt?.ververs();
}
let _klankenOpen = false;

function _slotkeusBinden(plek) {
  const keus = plek.querySelector('.kk-slotkeus');
  if (!keus) return;
  const budget = +keus.dataset.budget;
  const som = () => [...keus.querySelectorAll('.kk-slotrij')].reduce((s, r) => s + (+r.dataset.niveau) * (+r.querySelector('[data-aantal]').textContent), 0);
  keus.querySelectorAll('[data-stap]').forEach(b => b.addEventListener('click', () => {
    const rij = b.closest('.kk-slotrij');
    const n = rij.querySelector('[data-aantal]');
    const nieuw = Math.max(0, Math.min(+rij.dataset.max, +n.textContent + (+b.dataset.stap)));
    const oud = +n.textContent;
    n.textContent = nieuw;
    if (som() > budget) n.textContent = oud;      // past niet in het budget
    keus.querySelector('[data-som]').textContent = `${som()} / ${budget}`;
  }));
}

// Hoe elk spel opengaat, met `naar` als de kracht waar het bij begint. Eén lijst voor het
// blad en voor het beurtscherm (beurt.js).
// `kijk` is een verzonnen stand: dan draait het spel op een personage dat niet
// bestaat. Hij wordt hier **vastgehouden** en niet uit een module-variabele
// gelezen — een spel houdt dit object zijn hele leven vast, en als `kracht()`
// later terugviel op `_stand` keek je ineens naar je eigen personage.
const _bij = (naar, kijk) => ({ id: kijk ? KIJK_ID : window._lastCharId, naar, kijk: !!kijk,
  kracht: () => kijk || _stand, naam: () => (kijk || _stand)?.persoon?.naam || '',
  ververs: () => { if (!kijk) krachtBlok(); }, eigenKlik: () => { _eigenKlik = Date.now(); } });
const OPENT = {
  boek: _boekOpen, pact: _pactOpen, werkbank: _werkbankOpen,
  lied: (n, kijk) => liedboek.openen(_bij(n, kijk)), inkt: (n, kijk) => inktrol.openen(_bij(n, kijk)),
  sluip: (n, kijk) => schaduwpad.openen(_bij(undefined, kijk)), jacht: (n, kijk) => jacht.openen(_bij(undefined, kijk)),
  gunst: (n, kijk) => lettertjes.openen(_bij(n, kijk)), klok: (n, kijk) => klok.openen(_bij(n, kijk)),
  rots: (n, kijk) => window._rotsOpen?.(n, kijk),
  oer: (n, kijk) => oerbron.openen(_bij(n, kijk)), eed: (n, kijk) => eed.openen(_bij(n, kijk)),
  medaille: (n, kijk) => medaillekast.openen(_bij(n, kijk)),
};
// Het spel van een class, voor wie er van buiten heen wil.
const DEUR = [
  ['boek', 'Veldboek', 'paw-print', k => k.wildshape], ['lied', 'Het liedboek', 'music', k => k.liedboek], ['inkt', 'De inktrol', 'feather', k => k.acties.some(a => a.inkt)],
  ['sluip', 'Het schaduwpad', 'eye-off', k => k.acties.some(a => a.sluip)], ['jacht', 'De jacht', 'crosshair', k => k.jacht], ['klok', 'De klokkentoren', 'church', k => k.klok],
  ['rots', 'De rotswand', 'mountain', k => k.id === 'barbarian'], ['oer', 'De Bron', 'droplets', k => k.oerbron], ['eed', 'De Eed', 'shield', k => k.eed],
  ['gunst', 'De kleine lettertjes', 'scroll-text', k => k.lettertjes?.gunsten.length], ['werkbank', 'De werkbank', 'hammer', k => k.werkbank],
];
// ── Het spel van een class bekijken zonder hem te spelen ─────────────────────
// Op het kaartje van een class in het Heldenboek staat een knop naar zijn spel.
// Dat boek wordt vooral door de DM opengeslagen, en die speelt geen Barbarian;
// een knop die alleen voor de speler van díé class werkt, werkt dus op dertien
// van de veertien kaartjes niet. Daarom draait hij hier op een **verzonnen
// personage van level 20** (`GET /klassekracht/kijk/:klasse`), en houdt
// `api.js` alles tegen wat zo'n stand zou willen bewaren.
//
// Welk spel bij welke class hoort wordt **niet** apart opgeschreven: dezelfde
// `DEUR`-regels die je eigen blad gebruikt, losgelaten op die verzonnen stand.
// Een kracht die er morgen bij komt verschijnt daarmee vanzelf ook hier.
const MODULE = { boek: 'veldboek', lied: 'liedboek', inkt: 'inktrol', sluip: 'schaduwpad',
  jacht: 'jacht', klok: 'klok', rots: 'rots', oer: 'oerbron', eed: 'eed', gunst: 'lettertjes',
  werkbank: 'werkbank', pact: 'contract', medaille: 'medaillekast' };
// Twee spellen staan niet in `DEUR`, want op je eigen blad open je ze ergens
// anders: Het Pact van de Warlock (bij zijn invocations) en de medaillekast
// van de martials (die hangt aan het personage, niet aan een class).
const KAART_DEUR = [
  ['pact', 'Het Pact', 'scroll-text', (k) => k.pact],
  ['medaille', 'De medaillekast', 'award', (k, stand) => !!stand.medailles],
];
const _kijkCache = new Map();

/** De verzonnen stand van een class, en welke spellen erbij horen. */
async function kijkDeuren(klasse) {
  if (!klasse) return { stand: null, deuren: [] };
  if (!_kijkCache.has(klasse)) {
    _kijkCache.set(klasse, api.get(`/klassekracht/kijk/${encodeURIComponent(klasse)}`)
      .then((r) => (r?.kracht ? { ...r.kracht, _rage: r.rage || null } : null)).catch(() => null));
  }
  const stand = await _kijkCache.get(klasse);
  if (!stand) return { stand: null, deuren: [] };
  const deuren = [];
  for (const k of stand.klassen || []) {
    for (const [spel, naam, icoon, test] of [...DEUR, ...KAART_DEUR]) {
      if (test(k, stand) && !deuren.some((d) => d.spel === spel)) deuren.push({ spel, naam, icoon, thema: k.thema });
    }
  }
  return { stand, deuren };
}

/** Open dat spel in kijkstand: alles staat er, niets wordt bewaard. */
async function kijkOpen(klasse, spel) {
  const { stand } = await kijkDeuren(klasse);
  if (!stand || !MODULE[spel]) return false;
  await laad(MODULE[spel]);
  await OPENT[spel]?.(undefined, stand);
  return true;
}

const krachtDeuren = () => (_stand?.klassen || []).flatMap(k => DEUR.filter(d => d[3](k)).map(([spel, naam, icoon]) => ({ spel, naam, icoon, thema: k.thema })));
/** Dezelfde knoppen naar het spel van je class, bovenaan Vaardigheden. Een kopie van wat op je blad staat, dus altijd gelijk. */
function deurenOver() {
  const naar = document.getElementById('prog-deuren'); if (!naar) return;
  const knoppen = [...document.querySelectorAll('#kracht-blok .kk-boek')].map(b => {
    const k = b.cloneNode(true); k.addEventListener('click', () => b.click()); return k;
  });
  // De Barbarian gaat zijn spel in met de grote Rage-knop en heeft dus geen deur om over te nemen.
  if ((_stand?.klassen || []).some(k => k.id === 'barbarian')) {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'kk-boek kk-boek--rots'; k.innerHTML = `${ic('mountain')} De rotswand<span>Rage</span>`;
    k.addEventListener('click', () => OPENT.rots()); knoppen.unshift(k);
  }
  naar.replaceChildren(...knoppen);
}
/** Zet een kracht in vanaf een ander scherm: open zijn spel, teken zijn paneel in `plek`, of doe hem meteen. Geeft true als er een paneel kwam. */
function krachtInzet(sleutel, plek) {
  const [kid, aid] = sleutel.split('.'), k = _stand?.klassen.find(x => x.id === kid), a = k?.acties.find(x => x.id === aid);
  if (!a) return false;
  const spel = a.vormen ? 'boek' : a.contract ? 'gunst' : ['lied', 'inkt', 'sluip', 'jacht', 'klok', 'rots', 'oer', 'eed'].find(s => a[s]);
  if (spel) { OPENT[spel](a.vormen ? undefined : aid); return false; }
  if (!_heeftPaneel(a)) { _doe(window._lastCharId, kid, aid, {}); return false; }
  plek.innerHTML = _paneelHtml(k, a); _slotkeusBinden(plek); _binden(plek, window._lastCharId);
  return true;
}

function _binden(el, id) {
  el.querySelectorAll('[data-kk]').forEach(b => b.addEventListener('click', () => {
    const [kid, aid] = b.dataset.kk.split('.');
    const k = _stand.klassen.find(x => x.id === kid);
    const a = k?.acties.find(x => x.id === aid);
    if (!a) return;
    if (_heeftPaneel(a)) { _open = _open === b.dataset.kk ? null : b.dataset.kk; krachtBlok(); return; }
    _doe(id, kid, aid, {});
  }));
  el.querySelectorAll('[data-kk-dicht]').forEach(b => b.addEventListener('click', () => { _open = null; krachtBlok(); }));
  for (const [spel, open] of Object.entries(OPENT)) {
    el.querySelectorAll(`[data-kk-${spel}]`).forEach(b => b.addEventListener('click', () => open(b.getAttribute(`data-kk-${spel}`))));
  }
  el.querySelectorAll('[data-kk-klank]').forEach(sel => sel.addEventListener('change', async () => {
    try { await api.put(`/characters/${id}/klassekracht/klank`, { sleutel: sel.dataset.kkKlank, emoteId: sel.value || null }); }
    catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
  }));
  el.querySelectorAll('[data-kk-doe]').forEach(b => b.addEventListener('click', () => {
    const [kid, aid] = b.dataset.kkDoe.split('.');
    const paneel = b.closest('.kk-paneel');
    const body = {};
    paneel.querySelectorAll('[data-v]').forEach(v => { body[v.dataset.v] = v.value; });
    paneel.querySelectorAll('[data-v-radio]:checked').forEach(v => { body[v.dataset.vRadio] = v.value; });
    const rijen = [...paneel.querySelectorAll('.kk-slotrij')];
    if (rijen.length) body.slots = rijen.flatMap(r => Array(+r.querySelector('[data-aantal]').textContent).fill(+r.dataset.niveau));
    _doe(id, kid, aid, body);
  }));
  el.querySelectorAll('[data-kk-einde]').forEach(b => b.addEventListener('click', async () => {
    const [klasse, actie] = b.dataset.kkEinde.split('.');
    if (actie === 'wildshape') { try { await _mensWorden(id); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); } return; }
    try { await api.post(`/characters/${id}/klassekracht/einde`, { klasse, actie }); } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
    krachtBlok();
  }));
  el.querySelector('[data-kk-inspiratie]')?.addEventListener('click', async () => {
    try {
      const r = await api.post(`/characters/${id}/inspiratie/gebruik`, {});
      window._showToast?.(`${ic('music')} Bardic Inspiration: +${r.worp.totaal}`);
    } catch (e) { window._showToast?.(e?.message || 'Dat lukte niet'); }
    krachtBlok();
  });
}

async function _doe(id, klasse, actie, body) {
  if (_bezig) return;
  _bezig = true;
  try {
    const r = await api.post(`/characters/${id}/klassekracht`, { klasse, actie, ...body });
    _open = null;
    const k = _stand?.klassen.find(x => x.id === klasse);
    const u = r.uitkomst || {};
    if (mijnId() === id) { _eigenKlik = Date.now(); _flits(k?.thema, u.woord || k?.acties.find(x => x.id === actie)?.label, u.getal); }
    window._showToast?.(`${ic(k?.acties.find(x => x.id === actie)?.icoon || 'sparkles')} ${esc(u.tekst || 'Gedaan')}`);
  } catch (e) {
    // Genezen op volle HP: de server vraagt eerst. Ja → hetzelfde verzoek met
    // `toch`, zodat het nog altijd één bewuste klik is.
    if (e?.data?.vol && !body?.toch) {
      const label = _stand?.klassen.find(x => x.id === klasse)?.acties.find(x => x.id === actie)?.label || 'deze kracht';
      _bezig = false;
      if (confirm(`${e.message}. ${label} toch gebruiken? Het kost je wel wat, en geneest niets.`)) {
        return await _doe(id, klasse, actie, { ...body, toch: true });
      }
      return;
    }
    window._showToast?.(e?.message || 'Dat lukte niet');
  } finally {
    _bezig = false;
    krachtBlok();
  }
}

// ── De flits op je eigen scherm ──────────────────────────────────────────────
function _flits(thema, woord, getal) {
  const t = THEMA[thema] || THEMA.wizard;
  document.getElementById('kk-flits')?.remove();
  const ov = document.createElement('div');
  ov.id = 'kk-flits';
  ov.className = 'kk-flits';
  ov.style.setProperty('--kk-a', t.a);
  ov.style.setProperty('--kk-b', t.b);
  ov.innerHTML = `<div class="kk-gloed"></div><div class="kk-woord">${esc(woord || '')}</div>${getal != null ? `<div class="kk-getal">${getal}</div>` : ''}`;
  document.body.appendChild(ov);
  void ov.offsetWidth;
  ov.classList.add('is-aan');
  setTimeout(() => { ov.classList.add('is-weg'); setTimeout(() => ov.remove(), 600); }, 1500);
}

// ── Het tafelscherm ──────────────────────────────────────────────────────────

function _figuur(soort, d) {
  if (RUSTIG()) return '';
  switch (soort) {
    case 'stralen': return '<div class="kk-fig kk-fig--stralen"></div>';
    case 'golven':  return `<div class="kk-fig kk-fig--golven">${'<i></i>'.repeat(4)}</div>`;
    case 'snelheid': return '<div class="kk-fig kk-fig--snelheid"></div>';
    case 'cirkel': return `
      <svg class="kk-fig kk-fig--cirkel" viewBox="0 0 200 200" aria-hidden="true">
        <circle pathLength="1" cx="100" cy="100" r="92"/><circle pathLength="1" cx="100" cy="100" r="76" class="kk-c2"/>
        <polygon pathLength="1" points="100,14 174,143 26,143"/><polygon pathLength="1" points="100,186 26,57 174,57"/>
        <circle pathLength="1" cx="100" cy="100" r="40" class="kk-c3"/>
      </svg>`;
    case 'haal': return `<svg class="kk-fig kk-fig--haal" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M8 92 C 34 64, 60 38, 94 6"/></svg>`;
    case 'penseel': return `<svg class="kk-fig kk-fig--penseel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M4 70 C 22 30, 46 26, 58 48 S 86 72, 97 22"/><path pathLength="1" class="kk-p2" d="M10 88 C 40 80, 62 86, 92 78"/></svg>`;
    case 'vizier': return `<div class="kk-fig kk-fig--vizier"><i></i><i></i><i></i><i></i><b></b></div>`;
    case 'bundels': {
      const n = Math.max(1, d?.stralen?.length || 1);
      return `<div class="kk-fig kk-fig--bundels">${Array.from({ length: n }, (_, i) =>
        `<i style="--i:${i};--y:${Math.round(((i + 1) / (n + 1)) * 100)}%"></i>`).join('')}</div>`;
    }
    default: return '';
  }
}

function _deeltjes(naam, n) {
  if (RUSTIG()) return '';
  return Array.from({ length: n }, () => {
    const x = Math.round(Math.random() * 100), d = (2.4 + Math.random() * 2.4).toFixed(2);
    const v = (Math.random() * 1.2).toFixed(2), s = (14 + Math.random() * 22).toFixed(0);
    const dx = Math.round((Math.random() - 0.5) * 160), r = Math.round((Math.random() - 0.5) * 120);
    return `<span class="kk-deeltje" style="--x:${x}%;--d:${d}s;--v:${v}s;--s:${s}px;--dx:${dx}px;--r:${r}deg">${ic(naam)}</span>`;
  }).join('');
}

const _portret = (p, cls = '') => p ? `
  <div class="kk-portret ${cls}">
    <span>${esc((p.naam || '?').trim().charAt(0).toUpperCase())}</span>
    <img src="${api.thumbUrl(p.thumb)}" alt="" onerror="this.remove()"${p.focus ? ` style="object-position:${esc(p.focus)}"` : ''}>
  </div>` : '';

function _telOp(el, doel) {
  if (!el || doel == null) return;
  const start = performance.now(), duur = 900;
  const stap = () => {
    const t = Math.min(1, (performance.now() - start) / duur);
    el.textContent = Math.round(doel * (1 - Math.pow(1 - t, 3)));
    if (t < 1) setTimeout(stap, 30);         // geen rAF: een achtergrondtab staat dan stil
  };
  stap();
}

function _merken() {
  let m = document.getElementById('rage-merken');      // dezelfde hoek als de Barbarian
  if (!m) { m = document.createElement('div'); m.id = 'rage-merken'; m.className = 'rage-merken'; document.body.appendChild(m); }
  return m;
}

function _merk(d, aan) {
  const m = _merken();
  const sleutel = `${d.characterId}|${d.klasse}|${d.actie}`;
  const oud = [...m.querySelectorAll('.kk-merk')].find(x => x.dataset.sleutel === sleutel);
  if (!aan) { if (oud) { oud.classList.add('is-weg'); setTimeout(() => oud.remove(), 1200); } return; }
  if (oud) return;
  const t = _themaVan(d);
  const el = document.createElement('div');
  el.className = 'rage-merk kk-merk';
  el.dataset.sleutel = sleutel;
  el.dataset.char = d.characterId;
  el.style.setProperty('--kk-a', t.a);
  el.style.setProperty('--kk-b', t.b);
  el.innerHTML = `
    <div class="rage-merk-portret">
      <span>${esc((d.naam || '?').trim().charAt(0).toUpperCase())}</span>
      <img src="${api.thumbUrl(d.bron?.thumb || d.characterId)}" alt="" onerror="this.remove()">
    </div>
    <div class="rage-merk-tekst"><b>${esc(d.naam)}</b><span>${ic(t.deeltje)} ${esc(d.label || d.woord)}${d.tekst ? ' · ' + esc(d.tekst) : ''}</span></div>`;
  m.appendChild(el);
  void el.offsetWidth;
  el.classList.add('is-aan');
}

// Een gedaante neemt zijn omgeving mee; de rest houdt het thema van zijn klasse.
const _themaVan = (d) => {
  const t = THEMA[d.thema] || THEMA.wizard;
  const o = d.omgeving && OMGEVING[d.omgeving];
  return o ? { ...t, a: o.a, b: o.b, deeltje: o.icoon } : t;
};

function _emote(d) {
  if (!d?.emote) return;
  // Iets later dan de flits: eerst het beeld, dan de stem.
  setTimeout(() => bestand(api.fileUrl(d.emote)), 450);
}

function _moment(d) {
  const t = _themaVan(d);
  document.getElementById('kk-moment')?.remove();
  // Een gedaante heeft zijn eigen moment, hetzelfde als op het scherm van de speler.
  if (d.vorm) {
    window.soundManager?.klasseKlank?.(d.thema); _emote(d);
    veldboek.wisselMoment({ mens: d.bron, beest: d.vorm, omgeving: d.omgeving, wie: d.naam, pad: d.pad, klaar: () => { if (d.actief) _merk(d, true); } });
    return;
  }
  // De werkbank bouwt op tafel dezelfde tekening als bij de speler.
  if (d.blauwdruk) { _emote(d); werkbank.moment(d); return; }
  if (d.medaille) { medaillekast.moment(d); return; }
  if (d.lied) { _emote(d); liedboek.moment(d); return; }
  if (d.sluip) { schaduwpad.moment(d).then(() => _emote(d)); return; }
  // Gaat het merkteken mee naar een ander, dan eerst het oude doelwit uit de hoek.
  if (d.jacht) { _emote(d); jacht.moment(d).then(() => { if (!d.actief) return; const m = { ...d, actie: 'mark' }; _merken().querySelectorAll('.kk-merk').forEach(x => { if (x.dataset.sleutel === `${m.characterId}|${m.klasse}|mark`) x.remove(); }); _merk(m, true); }); return; }
  if (d.rots) { _emote(d); rots.moment(d).then(() => { if (d.actief) _merk(d, true); }); return; }
  if (d.contract) { _emote(d); lettertjes.moment(d).then(() => { if (d.actief) _merk(d, true); }); return; }
  if (d.klok) { _emote(d); klok.moment(d).then(() => { if (d.actief) _merk(d, true); }); return; }
  if (d.oer) { _emote(d); oerbron.moment(d); return; }
  if (d.eed) { _emote(d); eed.moment(d).then(() => { if (d.actief) _merk(d, true); }); return; }
  // De inktrol schildert op tafel dezelfde techniek.
  if (inktrol?.kan(d)) { _emote(d); inktrol.moment(d).then(() => { if (d.actief) _merk(d, true); }); return; }
  const ov = document.createElement('div');
  ov.id = 'kk-moment';
  ov.className = `kk-moment kk-moment--${t.figuur}`;
  ov.dataset.thema = d.thema;
  ov.style.setProperty('--kk-a', t.a);
  ov.style.setProperty('--kk-b', t.b);
  const metDoel = d.doel && d.doel.id !== d.bron?.id;
  ov.innerHTML = `
    <div class="kk-gloed"></div>
    ${_figuur(t.figuur, d)}
    <div class="kk-deeltjes">${_deeltjes(t.deeltje, 22)}</div>
    <div class="kk-midden">
      <div class="kk-portretten${metDoel ? ' kk-portretten--twee' : ''}">
        ${_portret(d.bron)}
        ${metDoel ? `<div class="kk-straal"></div>${_portret(d.doel, 'kk-portret--doel')}` : ''}
      </div>
      <div class="kk-woord">${esc(d.woord || d.label || '')}</div>
      ${d.getal != null ? `<div class="kk-getal" data-getal="${d.getal}">0</div>` : ''}
      ${d.stralen ? `<div class="kk-stralen">${d.stralen.map(s => `<span>${s}</span>`).join('')}</div>` : ''}
      <div class="kk-regel">${esc(d.naam)}${metDoel ? ` → ${esc(d.doel.naam)}` : ''}${d.tekst ? ` · ${esc(d.tekst)}` : ''}</div>
      ${d.formule && d.worpen?.length ? `<div class="kk-worpen">${esc(d.formule)} · ${d.worpen.join(' + ')}</div>` : ''}
    </div>`;
  document.body.appendChild(ov);
  void ov.offsetWidth;
  ov.classList.add('is-aan');
  setTimeout(() => _telOp(ov.querySelector('.kk-getal'), d.getal), 900);
  window.soundManager?.klasseKlank?.(d.thema);
  _emote(d);
  setTimeout(() => {
    ov.classList.add('is-weg');
    setTimeout(() => ov.remove(), 900);
    if (d.actief) _merk(d, true);
  }, d.getal != null ? 5000 : 4200);
}

// `klasse:display` — alleen het tafelscherm.
function krachtDisplay(d) {
  if (!d) return;
  if (Array.isArray(d.opruimen)) {
    const m = document.getElementById('rage-merken');
    m?.querySelectorAll('.kk-merk').forEach(x => {
      if (d.opruimen.includes(x.dataset.char)) { x.classList.add('is-weg'); setTimeout(() => x.remove(), 1200); }
    });
    return;
  }
  if (d.einde) { _merk(d, false); return; }
  const spel = _spelVan(d);
  if (!spel) { _moment(d); return; }
  // Haalt het tafelscherm het spel niet op, dan staat in elk geval het merkteken er.
  laad(spel).then(() => _moment(d), () => { if (d.actief) _merk(d, true); });
}

// `klasse:updated` — iedereen in de campagne.
function krachtOntvang(d) {
  if (!d?.characterId) return;
  if (window._lastCharId === d.characterId || window._lastCharId === d.doelId) krachtBlok();
  if (window._isDisplayMode || d.stil || d.einde) return;
  const ik = mijnId();
  if (ik === d.characterId) {
    // Zelf gedrukt? Dan flitste het al. Anders deed de DM het namens jou.
    if (Date.now() - _eigenKlik > 3000) {
      if (d.vorm) laad('veldboek').then(() => veldboek.wisselMoment({ mens: _ik(), beest: d.vorm, omgeving: d.omgeving, pad: d.pad })).catch(() => {});
      else _flits(d.thema, d.woord, d.getal);
    }
    return;
  }
  // Wie zichzelf geneest ziet het al in zijn eigen raam.
  if (ik && ik === d.doelId && !(d.eed && d.characterId === ik)) {
    _flits(d.thema, d.woord, d.getal);
    window._showToast?.(`${ic('sparkles')} ${esc(d.naam)}: ${esc(d.woord)} — ${esc(d.tekst || '')}`);
    return;
  }
  window._showToast?.(`${ic('sparkles')} ${esc(d.naam)}: ${esc(d.woord || d.label || '')}`);
}

window._krachtBlok = krachtBlok;
window._krachtStand = () => _stand;
window._krachtDeuren = krachtDeuren;
window._krachtOpen = (spel, naar) => OPENT[spel]?.(naar);
window._krachtInzet = krachtInzet;
window._krachtDeurenOver = deurenOver;
window._krachtEigenKlik = () => { _eigenKlik = Date.now(); };
window._gedaanteBlok = _gedaanteBlok;
window._krachtDisplay = krachtDisplay;
window._krachtOntvang = krachtOntvang;
// Een tekening van de werkbank in de Boedel van iemand die geen Artificer is: haal hem dan pas
// op. `werkbank.js` zet zijn eigen versie over deze heen, en de Boedel tekent zich nog eens.
window._werkbankPlaatje = (item) => {
  if (item?.data?.werkbank || /^wb_/.test(item?.id || '')) laad('werkbank').then(() => window._knapzakCarouselRender?.()).catch(() => {});
  return '';
};
// Het tafelscherm weet niet wie er straks iets doet, en mag niet haperen: dat haalt ze rustig allemaal.
setTimeout(() => { if (window._isDisplayMode) laad(...Object.keys(SPEL)).catch(() => {}); }, 5000);
// Het Heldenboek vraagt hier welke spellen bij een class horen en opent ze in kijkstand.
window._klasseSpel = { deuren: kijkDeuren, open: kijkOpen };
