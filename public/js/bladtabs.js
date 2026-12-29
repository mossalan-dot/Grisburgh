// De andere tabbladen van het spelersblad: Groep, Boedel, Berichten en Facties. Net als
// blad.js haalt dit bestand niets op en bewaart het niets: app.js legt alles klaar, en
// elke functie geeft de html voor de stand van dat moment terug.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const ic = (n, o) => globalThis.window?.icon?.(n, o) || '';
const TOETS = `onkeydown="if((event.key==='Enter'||event.key===' ')&&event.target===this){event.preventDefault();this.click()}"`;

// ── Groep ────────────────────────────────────────────────────────────────────
// Dezelfde woorden als in een gevecht (HP_LABELS in dm-panel.js): wie "zwaar gewond" is,
// heet dat op elk scherm. Van een ander zie je alleen dat woord: geen cijfers, en ook geen ring,
// want aan een ring lees je het percentage alsnog af. De kleur hoort daarom bij het woord.
const HP_WOORD = [[1, 'ongedeerd', 'healthy'], [.8, 'geschaafd', 'healthy'], [.6, 'licht gewond', 'lightly'], [.4, 'gewond', 'wounded'], [.2, 'zwaar gewond', 'critical'], [.0001, 'stervend', 'critical'], [-Infinity, 'buiten gevecht', 'down']];
const _trede = (pct) => HP_WOORD.find(([min]) => pct / 100 >= min);
export const hpWoord = (pct) => _trede(pct)[1];
export function hpKlas(pct) { return pct > 75 ? 'hp-healthy' : pct > 50 ? 'hp-lightly' : pct > 25 ? 'hp-wounded' : pct > 0 ? 'hp-critical' : 'hp-down'; }

/** Eén regel op Groep: portret (bij jezelf met HP-ring), naam, wat hij is en hoe hij eraan toe is. */
export function wie(w) {
  const R = 44, om = +(2 * Math.PI * R).toFixed(1), ring = w.pct == null ? '' : w.zelf ? hpKlas(w.pct) : `hp-${_trede(w.pct)[2]}`, deel = p => (om * Math.max(0, Math.min(100, p)) / 100).toFixed(1);
  const conds = w.conds || [], stand = w.stand ? `<span class="sv-wie-stand${ring ? ` is-${ring}` : ''}">${w.stand}</span>` : '';
  return `<div class="party-portrait sv-wie${w.zelf ? ' party-portrait--self' : ''}${w.klas ? ` ${w.klas}` : ''}${w.afwezig ? ' party-portrait--afwezig' : ''}"${w.klik ? ` role="button" tabindex="0" onclick="${w.klik}" ${TOETS}` : ''}${w.titel ? ` title="${esc(w.titel)}"` : ''}>
    <div class="party-portrait-ring-wrap">
      ${!w.zelf || w.pct == null ? '' : `<svg class="party-hp-ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="${R}" class="party-hp-ring-bg"/>
        <circle cx="50" cy="50" r="${R}" class="party-hp-ring-fill party-hp-ring-${ring}" data-ring="${esc(w.id)}" data-pct="${w.pct}" stroke-dasharray="${deel(w.pct)} ${om}" transform="rotate(-90 50 50)"/>
        ${w.tempPct ? `<circle cx="50" cy="50" r="48" class="party-hp-ring-temp" stroke-dasharray="${(3.016 * Math.min(100, w.tempPct)).toFixed(1)} 301.6" transform="rotate(-90 50 50)"/>` : ''}
      </svg>`}
      <div class="party-portrait-avatar-wrap${w.zelf ? ` avatar-${ring}` : ''}"${w.badges ? ` data-char="${esc(w.id)}"` : ''}>
        ${w.beeld ? `<img src="${esc(w.beeld)}" class="party-portrait-img" alt=""${w.focus ? ` style="object-position:${esc(w.focus)}"` : ''} onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ''}
        <div class="party-portrait-fallback" style="display:${w.beeld ? 'none' : 'flex'}">${ic(w.icoon || 'user')}</div>
        ${w.tralies ? '<span class="party-portrait-tralies" aria-hidden="true"></span>' : ''}
      </div>
    </div>
    <div class="sv-wie-tekst"><b class="party-portrait-name">${esc(w.naam)}</b>
      ${w.sub ? `<span class="party-portrait-sub${w.subKlas ? ` ${w.subKlas}` : ''}">${w.sub}</span>` : ''}
      ${conds.length ? `<span class="sv-wie-conds">${conds.slice(0, 3).map(c => `<i style="--c:${esc(c.kleur)}">${ic(c.icoon)} ${esc(c.label)}</i>`).join('')}${conds.length > 3 ? `<i title="${esc(conds.slice(3).map(c => c.label).join(', '))}">+${conds.length - 3}</i>` : ''}</span>` : ''}
    </div>
    ${w.afwezig ? `<span class="sv-wie-stand">${ic('moon')} niet mee</span>` : stand}
  </div>`;
}

export function beurtrij(rij) {
  if (!rij.length) return '';
  return `<div class="player-dash-section player-dash-initiative"><div class="player-dash-section-title">${ic('swords')} Initiativevolgorde</div>
    <ol class="player-dash-init-list">${rij.map((r, i) => `<li class="player-dash-init-row${r.nu ? ' player-dash-init-active' : ''}${r.zelf ? ' player-dash-init-me' : ''}${r.klik ? ' player-dash-init-studied' : ''}"${r.nu ? ' aria-current="true"' : ''}${r.klik ? ` role="button" tabindex="0" onclick="${r.klik}" ${TOETS}` : ''}>
      <span class="player-dash-init-num">${i + 1}</span><span class="player-dash-init-name">${esc(r.naam)}</span>
      ${r.conds.length ? `<span class="player-dash-init-conds">${r.conds.map(c => `<span class="player-dash-init-cond" style="color:${esc(c.kleur)}" title="${esc(c.label)}">${ic(c.icoon)}</span>`).join('')}</span>` : ''}
      ${r.klik ? `<span class="player-dash-init-kennis" title="Bestudeerd: bekijk wat je weet">${ic('book-open')}</span>` : ''}
      ${r.nu ? '<span class="sv-aanzet">aan zet</span>' : ''}</li>`).join('')}</ol></div>`;
}

export function groep(b) {
  return `<div class="sv-kolommen">
    <div class="sv-kolom"><div id="party-stemronde"></div>${beurtrij(b.beurten)}
      <div class="player-dash-section"><div class="player-dash-section-title">${ic('users')} Mijn party</div><div class="sv-wie-rij">${b.party.map(wie).join('')}</div></div></div>
    <div class="sv-kolom sv-kolom--erbij">
      <div class="player-dash-section sv-meelopers"><div class="player-dash-section-title">${ic('footprints')} Wie loopt er mee</div>
        ${b.groepen.filter(g => g.lijst.length).map(g => `<div class="party-groep-kop">${ic(g.icoon)} ${esc(g.kop)}</div><div class="sv-wie-rij">${g.lijst.map(wie).join('')}</div>`).join('')}
        <div id="party-gevangenen"></div></div>
      <div id="party-gevallenen"></div></div>
  </div>`;
}

// ── Boedel ───────────────────────────────────────────────────────────────────
export const MUNTEN = ['fl', 'kn', 'cl'];
const WAARDE = { fl: 100, kn: 10, cl: 1, gp: 100, sp: 10, cp: 1, ep: 50, pp: 1000 };
export const inCl = (m) => (m.fl || 0) * 100 + (m.kn || 0) * 10 + (m.cl || 0);
export const uitCl = (n) => ({ fl: Math.floor(n / 100), kn: Math.floor((n % 100) / 10), cl: n % 10 });
/** "1,34" is 1 goud, 3 zilver en 4 koper; "3 kn" mag ook. Wat hij niet snapt is `null`, nooit een gok. */
export function bedrag(tekst) {
  const t = String(tekst ?? '').trim().toLowerCase(); if (!t) return null;
  const kaal = t.match(/^(\d+)(?:[.,](\d{1,2}))?$/);
  if (kaal) return Number(kaal[1]) * 100 + Number((kaal[2] || '').padEnd(2, '0'));
  let som = 0; const rest = t.replace(/(\d+)\s*(fl|kn|cl|gp|sp|cp|ep|pp)\b[\s,+]*/g, (_, n, m) => { som += n * WAARDE[m]; return ''; });
  return rest.trim() || !som ? null : som;
}

export function beurs(b) {
  const vak = (m) => `<div class="player-currency-item sv-munt sv-munt--${m}">
    <span class="player-currency-coin" aria-hidden="true"><span></span></span>
    ${b.beheer && b.mag ? `<input class="player-currency-input" type="number" min="0" inputmode="numeric" id="dash-cur-${m}" aria-label="${esc(b.namen[m])}" value="${b.munten[m]}" onchange="window._dashCurrencySave()">` : `<b id="dash-cur-${m}">${b.munten[m]}</b>`}
    <span class="player-currency-name">${esc(b.namen[m])}</span></div>`;
  return `<div class="player-dash-section sv-beurs"><div class="player-dash-section-title">${ic('coins')} Beurs${b.gedeeld ? `<span class="sv-kop-rechts">${ic('users')} van de hele party</span>` : ''}</div>
    <div class="sv-munten">${MUNTEN.map(vak).join('')}</div>
    ${b.vraag || (b.mag && !b.beheer) ? `<div class="sv-betaal"><input id="dash-cur-bedrag" type="text" inputmode="decimal" autocomplete="off" placeholder="Vul hier een bedrag in" aria-label="Bedrag" oninput="window._bladtabs.reken()" onkeydown="if(event.key==='Enter')window._beursBoek(-1)">${b.vraag ? '<input id="dash-cur-waarvoor" type="text" autocomplete="off" maxlength="120" placeholder="Waarvoor? Mag leeg blijven" aria-label="Waarvoor">' : ''}
      <button type="button" class="dm-btn dm-btn-ghost" onclick="window._beursBoek(-1)">Betalen</button><button type="button" class="dm-btn dm-btn-ghost" onclick="window._beursBoek(1)">Ontvangen</button></div><p class="sv-betaal-uit" id="sv-betaal-uit" role="status"></p>` : ''}
    ${b.wacht?.length ? `<div class="sv-wacht"><b>${ic('hourglass')} Wacht op je DM</b><ul>${b.wacht.map(v => `<li><span>${esc(globalThis.window.formatCl(Math.abs(v.deltaCl)))} ${v.deltaCl < 0 ? 'betalen' : 'ontvangen'}${v.waarvoor ? `<small>${esc(v.waarvoor)}</small>` : ''}</span><button type="button" class="sv-rond" onclick="window._beursIntrekken('${escArg(v.id)}')" title="Intrekken" aria-label="Verzoek intrekken">${ic('x')}</button></li>`).join('')}</ul></div>` : ''}</div>`;
}
function reken() {
  const uit = document.getElementById('sv-betaal-uit'), v = document.getElementById('dash-cur-bedrag')?.value || ''; if (!uit) return;
  const cl = bedrag(v); uit.classList.remove('is-fout');
  uit.textContent = cl ? globalThis.window.formatCl(cl) : '';
}

// In welk vak een voorwerp ligt. De namen zijn die van ITEM_TYPE_GROEPEN in render-campagne.js,
// met de oude Nederlandse types erbij die nog op kaartjes staan.
const VAK = [
  ['Wapens & harnas', 'sword', ['Weapon', 'Ammunition', 'Armor', 'Shield', 'Wapen', 'Uitrusting']],
  ['Magische voorwerpen', 'sparkles', ['Magic Item', 'Wondrous item', 'Wondrous', 'Ring', 'Amulet', 'Rod', 'Staff', 'Wand', 'Toveritem']],
  ['Verbruik', 'flask-conical', ['Potion', 'Scroll', 'Poison', 'Consumable', 'Drank']],
  ['Uitrusting', 'backpack', ['Adventuring Gear', 'Gear', 'Tools', 'Gaming Set', 'Musical instrument', 'Spellbook', 'Trade Good', 'Vehicle']],
];
export function vakVan(item) { const t = item?.data?.itemType || item?.subtype || ''; return VAK.find(v => v[2].includes(t))?.[0] || 'Overig'; }
export function opVolgorde(items) {
  const plek = (i) => { const t = i.data?.itemType || i.subtype || '', v = VAK.findIndex(x => x[2].includes(t)); return v < 0 ? 999 : v * 20 + VAK[v][2].indexOf(t); };
  return [...items].sort((a, b) => plek(a) - plek(b) || a.name.localeCompare(b.name));
}
/** Eén uitklapje om te kiezen wat je ziet; `opties` is `[{v, naam, icoon, n}]` en `kies` de naam van een functie. */
export function uitklap(opties, aan, kies) {
  if (opties.length < 2) return '';
  const regel = (o) => `${ic(o.icoon)} <span>${esc(o.naam)}</span> <small>${o.n}</small>`, nu = opties.find(o => o.v === aan) || opties[0];
  return `<details class="sv-vakken"><summary aria-label="Laat zien: ${esc(nu.naam)}">${regel(nu)}</summary>
    <div class="sv-vakken-lijst">${opties.map(o => `<button type="button" aria-pressed="${o === nu}" onclick="${kies}('${escArg(o.v)}')">${regel(o)}</button>`).join('')}</div></details>`;
}
/** Filteren heeft pas zin met een volle rugzak die uit meer dan één soort bestaat. */
export function vakken(items, aan) {
  const n = {}; for (const i of items) { const v = vakVan(i); n[v] = (n[v] || 0) + 1; }
  const namen = [...VAK.map(v => v[0]), 'Overig'].filter(v => n[v]);
  if (items.length < 7 || namen.length < 2) return '';
  return uitklap(['', ...namen].map(v => ({ v, naam: v || 'Alles', icoon: VAK.find(x => x[0] === v)?.[1] || 'package', n: v ? n[v] : items.length })), aan, 'window._boedelVakKies');
}

export const goddelijk = (si) => !!(si.eed || si.zegen || ['eed', 'zegen', 'vloek'].includes(si.subtype) || si.status === 'vloek');

export function losseDingen(lijst, beheer) {
  if (!lijst.length && !beheer) return '';
  return `<div class="player-dash-section"><div class="player-dash-section-title">${ic('scroll-text')} Losse spullen</div>
    ${lijst.length ? `<ul class="sv-los">${lijst.map(si => `<li><span><b>${esc(si.name)}</b>${si.note ? `<small>${esc(si.note)}</small>` : ''}</span>
      ${si.entityId ? `<button type="button" class="sv-rond" onclick="window._openDetail('${escArg(si.entityType)}','${escArg(si.entityId)}')" title="Bekijk kaartje" aria-label="Bekijk het kaartje van ${esc(si.name)}">${ic('arrow-up-right')}</button>` : ''}
      ${beheer ? `<button type="button" class="sv-rond" onclick="window._dashRemoveItem('${escArg(si.id)}','${escArg(si.name)}')" title="Weggooien" aria-label="${esc(si.name)} weggooien">${ic('trash')}</button>` : ''}</li>`).join('')}</ul>` : ''}
    ${beheer ? `<div class="sv-erbij"><input id="dash-item-name" type="text" placeholder="Naam" aria-label="Naam" maxlength="80" onkeydown="if(event.key==='Enter')window._dashAddItem()"><input id="dash-item-note" type="text" placeholder="Notitie" aria-label="Notitie" maxlength="500" onkeydown="if(event.key==='Enter')window._dashAddItem()"><button type="button" class="dm-btn dm-btn-primary" onclick="window._dashAddItem()">Opschrijven</button></div>` : ''}</div>`;
}

// ── Berichten ────────────────────────────────────────────────────────────────
// Wat je open of dicht deed blijft zo als het blad zich hertekent (en dat doet het bij elke
// melding). Zonder eigen keuze ligt een brief dicht, en een geheim bericht open zodra je het las.
const _open = new Map();
export const isOpen = (m) => _open.get(m.id) ?? (m.type !== 'brief' && !!m.gelezen);
export const zetOpen = (id, aan) => _open.set(id, aan);
const _nieuwEerst = (l) => [...l].sort((a, b) => !!a.gelezen - !!b.gelezen || (b.timestamp || 0) - (a.timestamp || 0));

function brief(m, b) {
  const factie = m.thema === 'factie', open = isOpen(m);
  return `<article class="speler-brief-card${m.gelezen ? '' : ' speler-brief-card--nieuw'}${m.thema ? ` speler-brief-card--${esc(m.thema)}` : ''}${factie && !m.gelezen ? ' speler-brief-card--verzegeld' : ''}${open ? ' speler-brief-card--open' : ''}" data-mid="${esc(m.id)}"${factie ? ` style="--brief-kleur:${b.kleur(m.kleur)}"` : ''}>
    <button type="button" class="sv-brief-kop" aria-expanded="${open}" onclick="window._briefToggle('${escArg(m.id)}')">
      ${m.thema ? `<span class="speler-brief-letterhead speler-brief-letterhead--${esc(m.thema)}">${b.briefhoofd(m)}</span>` : ''}
      <span class="speler-brief-header"><span class="speler-brief-header-main">
        <b class="speler-brief-titel">${esc(m.titel || 'Een brief')}</b>
        ${m.afzender ? `<span class="speler-brief-afzender-inline">van <em>${esc(m.afzender)}</em></span>` : ''}
        <span class="speler-brief-meta-inline">${esc(m.datum || b.datum(m.timestamp))}<strong class="sv-nieuw">nieuw</strong></span></span>
        ${m.gelezen || factie ? '' : '<span class="brief-was" aria-hidden="true"><i></i><i></i></span>'}<span class="speler-brief-chevron" aria-hidden="true">▾</span></span></button>
    <div class="speler-brief-body">
      <div class="speler-brief-tekst parchment-block" data-stijl="${esc(m.briefstijl || 'oud')}">${b.tekst(m.tekst || '')}</div>
      <div class="sv-brief-voet">${m.entityId ? `<button type="button" class="dm-btn dm-btn-ghost" onclick="window._openDetail('${escArg(m.entityType)}','${escArg(m.entityId)}')">${ic('arrow-up-right')} Bekijk kaartje</button>` : ''}<button type="button" class="dm-btn dm-btn-ghost" onclick="window._briefPlayerDelete('${escArg(m.id)}')">${ic('trash')} Weggooien</button></div>
    </div></article>`;
}
function briefje(m, b) {
  const open = isOpen(m);
  return `<article class="speler-bericht-item sv-briefje${m.gelezen ? '' : ' speler-bericht-item--nieuw'}${open ? ' is-open' : ''}" data-mid="${esc(m.id)}">
    <button type="button" class="sv-briefje-kop" aria-expanded="${open}" onclick="window._briefjeVouw('${escArg(m.id)}')">${ic('eye')}<span><b class="sv-dicht">Alleen voor jou</b><small>${esc(b.datum(m.timestamp))}<strong class="sv-nieuw">nieuw</strong></small></span><span class="speler-brief-chevron" aria-hidden="true">▾</span></button>
    <div class="sv-briefje-in"><p class="speler-bericht-tekst">${esc(m.tekst)}</p><div class="sv-brief-voet"><button type="button" class="dm-btn dm-btn-ghost" onclick="window._berichtPlayerDelete('${escArg(m.id)}')">${ic('trash')} Weggooien</button></div></div></article>`;
}
export function post(b) {
  const brieven = _nieuwEerst(b.lijst.filter(m => m.type === 'brief')), briefjes = _nieuwEerst(b.lijst.filter(m => m.type !== 'brief'));
  const blok = (icoon, kop, inhoud) => `<div class="player-dash-section"><div class="player-dash-section-title">${ic(icoon)} ${kop}</div>${inhoud}</div>`;
  if (!b.lijst.length) return blok('mail', 'Berichten', '<p class="player-dash-empty">Er is nog geen post voor je.</p>');
  const l = brieven.length ? blok('mail', 'Brieven', `<div class="sv-post">${brieven.map(m => brief(m, b)).join('')}</div>`) : '', r = briefjes.length ? blok('message-circle', 'Geheime berichten', `<div class="sv-post">${briefjes.map(m => briefje(m, b)).join('')}</div>`) : '';
  return l && r ? `<div class="sv-kolommen"><div class="sv-kolom">${l}</div><div class="sv-kolom">${r}</div></div>` : l || r;
}

// ── Facties ──────────────────────────────────────────────────────────────────
export function aanzien(f, icoon) {
  const ladder = f.ladder || [], i = f.rang?.index ?? 0, winst = (r) => r.unlocks || r.boons || [];
  const verworven = ladder.filter(r => r.bereikt).flatMap(winst), next = ladder.find(r => !r.bereikt && winst(r).length);
  const volgende = next || f.rang?.volgende;
  return `<div class="player-dash-section sv-factie factie-card--${esc((f.stijl || '').replace(/[^a-z]/gi, '').toLowerCase())}"><div class="player-dash-section-title">${ic(icoon)} ${esc(f.naam)}</div>
    <b class="renown-rang">${esc(f.rang?.naam || '')}</b>
    ${ladder.length > 1 ? `<ol class="sv-ladder" aria-label="Rang ${i + 1} van ${ladder.length}">${ladder.map((r, k) => `<li class="${k < i ? 'is-geweest' : k === i ? 'is-nu' : ''}" title="${esc(r.naam || '')}"></li>`).join('')}</ol>` : ''}
    ${f.rang?.voordelen ? `<p class="renown-voordelen">${esc(f.rang.voordelen)}</p>` : ''}
    ${verworven.length ? `<div class="factie-boons">${verworven.map(u => u.entityId && u.entityType
      ? `<button type="button" class="factie-boon factie-boon--klik" title="${esc(u.tekst || u.naam || '')}" onclick="window._openDetail('${escArg(u.entityType)}','${escArg(u.entityId)}')">${esc(u.naam || '')} ${ic('arrow-up-right')}</button>`
      : `<span class="factie-boon factie-boon--stil" title="${esc(u.tekst || u.naam || '')}">${esc(u.naam || '')}</span>`).join('')}</div>` : ''}
    ${volgende ? `<p class="renown-volgende">${ic('lock')} <span>Hierna: <strong>${esc(volgende.naam)}</strong>${next && winst(next)[0]?.naam ? `, met ${esc(winst(next)[0].naam)}` : ''}</span></p>` : ''}</div>`;
}

if (globalThis.window) {
  window._bladtabs = { reken };
  // Een <details> sluit niet uit zichzelf als je ernaast tikt of op Escape drukt.
  const sluit = (ev) => document.querySelectorAll?.('.sv-vakken[open]').forEach(d => { if (ev.key === 'Escape' || (ev.type === 'click' && !d.contains(ev.target))) { d.open = false; if (ev.key) d.querySelector('summary').focus(); } });
  globalThis.document?.addEventListener('click', sluit); globalThis.document?.addEventListener('keydown', sluit);
}
