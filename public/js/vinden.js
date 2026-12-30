// Vinden in de meesterkamer: monsters en gevechten als tegels, en de aktes op een rij.
// Alleen zoeken en tekenen: dm-panel.js haalt op en hangt de knoppen aan `window._vn`.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n'));
const icon = (...a) => window.icon(...a);
const thumb = (id) => `/api/thumb/${encodeURIComponent(id)}`;
const opNaam = (a, b) => String(a || '').localeCompare(String(b || ''), 'nl');

// Elk woord moet ergens staan, en wat in de naam zit gaat voor. `velden(x)` geeft de naam en de rest.
export function zoekIn(lijst, q, velden) {
  const woorden = window._searchTokens(q);
  if (!woorden.length) return lijst.slice();
  const uit = [];
  for (const x of lijst) {
    const [naam, ...rest] = velden(x).map(window._normSearch);
    const alles = [naam, ...rest].join(' ');
    if (!woorden.every(w => alles.includes(w))) continue;
    uit.push({ x, p: naam.startsWith(woorden[0]) ? 0 : woorden.every(w => naam.includes(w)) ? 1 : 2 });
  }
  return uit.sort((a, b) => a.p - b.p).map(r => r.x);
}

export const monsterVelden = (m) => [m.name, m.statblock?.type, m.statblock?.size, m.statblock?.cr ? `CR ${m.statblock.cr}` : ''];
export const gevechtVelden = (akteNaam) => (e) => [e.name, ...(e.monsters || []).map(r => r.name), e.akteId ? akteNaam(e.akteId) : ''];

// Eerst waar je bent, dan wat er nog komt, dan terug in de tijd. `lijst` is [{ key, num, … }].
export function deelAktes(lijst, nu) {
  const op = [...lijst].sort((a, b) => (a.num ?? 99) - (b.num ?? 99));
  const hier = op.find(a => a.key === nu) || null;
  if (!hier) return { hier: null, straks: [], geweest: op.reverse() };
  const i = op.indexOf(hier);
  return { hier, straks: op.slice(i + 1), geweest: op.slice(0, i).reverse() };
}
export const akteVolgorde = (lijst, nu) => { const d = deelAktes(lijst, nu); return [...(d.hier ? [d.hier] : []), ...d.straks, ...d.geweest]; };

// ── De balk erboven. Hij blijft staan terwijl je typt; alleen wat eronder ligt wordt getekend. ──
export function balk({ soort, q, akte, aktes, hint, nieuw }) {
  return `
    <div class="vn-balk">
      <label class="vn-zoek">${icon('search')}<input type="search" id="vn-q-${soort}" value="${esc(q)}" placeholder="${esc(hint)}" aria-label="${esc(hint)}" autocomplete="off" spellcheck="false"
        oninput="window._vn.zoek('${soort}', this.value)"></label>
      ${aktes.length ? `<select class="dm-select vn-akte" aria-label="Akte" onchange="window._vn.akte('${soort}', this.value)">
        <option value="">Alle aktes</option>
        ${aktes.map(a => `<option value="${esc(a.key)}"${a.key === akte ? ' selected' : ''}>${esc(a.label)}</option>`).join('')}
      </select>` : ''}
      <button type="button" class="dm-btn dm-btn-primary" onclick="${nieuw.klik}">${icon('plus')} ${esc(nieuw.naam)}</button>
    </div>`;
}
const leeg = (tekst) => `<p class="vn-leeg">${tekst}</p>`;

// ── Monsters ──
// Zonder plaat zegt de kleur en het teken wat voor wezen het is.
const WEZEN = [
  ['beast', 'paw-print', '#6d5a2c'], ['dragon', 'flame', '#8e3b22'], ['undead', 'ghost', '#4c4a63'], ['humanoid', 'user', '#7a5a34'],
  ['construct', 'cog', '#5d6468'], ['plant', 'sprout', '#4f6b35'], ['elemental', 'tornado', '#2f6470'], ['fiend', 'flame-kindling', '#7d2a2a'],
  ['fey', 'flower-2', '#7a4a72'], ['ooze', 'droplets', '#5c6f2e'], ['aberration', 'brain-circuit', '#5a3f73'], ['giant', 'mountain', '#66594a'],
  ['monstrosity', 'bug', '#6b4a24'], ['celestial', 'sunset', '#96752a'],
];
export const wezen = (type) => { const t = String(type || '').toLowerCase(); const w = WEZEN.find(x => t.includes(x[0])); return w ? { icoon: w[1], kleur: w[2] } : { icoon: 'skull', kleur: '#6a5238' }; };
const plaat = (m, kl) => { const w = wezen(m?.statblock?.type);
  return `<span class="${kl}" style="--wezen:${w.kleur}">${icon(w.icoon)}${m?.imageId ? `<img src="${thumb(m.imageId)}" alt="" loading="lazy" style="object-position:${esc(m.imgFocus || 'center 20%')}" onerror="this.remove()">` : ''}</span>`; };

export function monsterTegel(m, metBlok) {
  const ac = parseInt(m.statblock?.ac), cr = String(m.statblock?.cr ?? '').trim();
  const id = escArg(m.id);
  return `
    <article class="vn-monster">
      <button type="button" class="vn-kijk" onclick="window._vn.monster('${id}')" title="${metBlok ? 'Statblock bekijken' : 'Nog geen statblock; openen om er een te maken'}">
        ${plaat(m, 'vn-plaat')}
        ${cr ? `<span class="vn-cr">CR ${esc(cr)}</span>` : ''}
        <span class="vn-naam">${esc(m.name)}</span>
        <span class="vn-meta">${m.maxHp ? `HP ${esc(m.maxHp)}` : ''}${Number.isFinite(ac) ? `${m.maxHp ? ' · ' : ''}AC ${ac}` : ''}${m.entityId ? ' · van een kaartje' : ''}</span>
      </button>
      <span class="vn-knoppen">
        <button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.monsterAddToCombat('${id}')" title="Zet hem bij de deelnemers van het gevecht">${icon('swords')} Toevoegen</button>
        <button type="button" class="dm-btn dm-btn-ghost vn-klein" onclick="window._vn.bewerk('${id}')" title="Bewerken" aria-label="${esc(m.name)} bewerken">${icon('pencil')}</button>
      </span>
    </article>`;
}

export function monstersHtml({ monsters, q, inAkte, srd = [], totaal, heeftBlok }) {
  const basis = inAkte ? monsters.filter(m => inAkte.has(m.id)) : monsters;
  const raak = zoekIn([...basis].sort((a, b) => opNaam(a.name, b.name)), q, monsterVelden);
  // Wat je niet hebt, staat vaak wel in de SRD. Alleen als je echt zoekt, anders is het een tweede bibliotheek.
  const heb = new Set(monsters.map(m => window._normSearch(m.name)));
  const extra = q.trim().length >= 2 ? zoekIn(srd.filter(m => !heb.has(window._normSearch(m.name))), q, m => [m.name]).slice(0, 8) : [];
  const niets = !totaal ? 'Nog geen monsters. Zoek er een in de SRD 5.2 door een Engelse naam te typen, of maak er zelf een.'
    : q.trim() ? `Geen monster met <em>${esc(q.trim())}</em>${inAkte ? ' in deze akte' : ''}.` : 'Bij deze akte horen nog geen monsters.';
  return `${raak.length ? `<div class="vn-monsters">${raak.map(m => monsterTegel(m, heeftBlok(m))).join('')}</div>` : leeg(niets)}
    ${extra.length ? `<section class="vn-srd"><h3 class="vn-kop">Nog niet van jou, wel in de SRD 5.2</h3><div class="vn-srd-rij">
      ${extra.map(m => `<button type="button" class="dm-btn dm-btn-ghost" onclick="window._vn.srd('${escArg(m.key)}')" title="Overnemen en bijschaven">${icon('plus')} ${esc(m.name)}${m.cr != null && m.cr !== '' ? ` <small>CR ${esc(m.cr)}</small>` : ''}</button>`).join('')}</div></section>` : ''}`;
}

// ── Gevechten ──
export function gevechtTegel(e, { monsterVan, thema, akte = '' }) {
  const rijen = e.monsters || [], n = rijen.reduce((s, r) => s + (parseInt(r.count) || 1), 0);
  const wie = rijen.map(r => `${(parseInt(r.count) || 1) > 1 ? `${parseInt(r.count)} × ` : ''}${r.name || monsterVan(r.monsterId)?.name || 'Naamloos'}`).join(', ');
  const [p, m] = [thema.player.join(','), thema.monster.join(',')], id = escArg(e.id);
  return `
    <article class="vn-gevecht" style="--p:${p};--m:${m}">
      <button type="button" class="vn-kijk" onclick="window.dmPanel.encEdit('${id}')" title="Openen">
        <span class="vn-rij">${rijen.slice(0, 5).map(r => plaat(monsterVan(r.monsterId), 'vn-gezicht')).join('')}${rijen.length > 5 ? `<span class="vn-gezicht vn-meer">+${rijen.length - 5}</span>` : ''}
          <span class="vn-tekens">${e.lootId ? `<i title="Er hangt een vondst aan">${icon('vault')}</i>` : ''}<i title="Thema: ${esc(thema.label)}">${icon(thema.iconName)}</i></span></span>
        <span class="vn-naam">${esc(e.name)}</span>
        <span class="vn-meta">${n ? esc(wie) : 'Nog geen tegenstanders'}</span>
        ${akte ? `<span class="vn-meta vn-waar">${esc(akte)}</span>` : ''}
      </button>
      <span class="vn-knoppen">
        <button type="button" class="dm-btn dm-btn-primary" onclick="window.dmPanel.encStart('${id}')" title="Gevecht starten">${icon('play')} Vechten</button>
        <button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.encEdit('${id}')">${icon('pencil')} Bewerken</button>
      </span>
    </article>`;
}

// Zonder zoekterm op een stapel per akte; wie zoekt wil de beste treffer bovenaan en leest de akte op de tegel.
export function gevechtenHtml({ gevechten, q, akte, aktes, nu, monsterVan, themaVan, akteNaam }) {
  const basis = akte ? gevechten.filter(e => (e.akteId || '') === akte) : gevechten;
  const raak = zoekIn([...basis].sort((a, b) => opNaam(a.name, b.name)), q, gevechtVelden(akteNaam));
  if (!raak.length) return leeg(!gevechten.length ? 'Nog geen gevechten klaargezet.' : q.trim() ? `Geen gevecht met <em>${esc(q.trim())}</em>${akte ? ' in deze akte' : ''}.` : 'Bij deze akte horen nog geen gevechten.');
  const tegels = (l, waar) => `<div class="vn-gevechten">${l.map(e => gevechtTegel(e, { monsterVan, thema: themaVan(e), akte: waar && e.akteId ? akteNaam(e.akteId) : '' })).join('')}</div>`;
  if (q.trim()) return tegels(raak, true);
  // Dezelfde stapels als bij Aktes. Een eigen kop per akte gaf een halflege rij voor elk los gevecht.
  const { hier, straks, geweest } = deelAktes(aktes, nu);
  const plek = new Map([hier, ...straks, ...geweest].filter(Boolean).map((a, i) => [a.key, i]));
  const stapel = (kop, l, waar) => l.length ? `<section class="vn-stapel"><h3 class="vn-kop">${kop}</h3>${tegels(l.sort((a, b) => plek.get(a.akteId) - plek.get(b.akteId)), waar)}</section>` : '';
  const van = (l) => { const k = new Set(l.map(a => a.key)); return raak.filter(e => k.has(e.akteId)); };
  return (hier ? stapel(`${esc(akteNaam(hier.key))} <em class="vn-nu">deze akte</em>`, van([hier])) : '')
    + stapel('Wat nog komt', van(straks), true) + stapel(hier ? 'Al gespeeld' : 'Per akte', van(geweest), true)
    + stapel('Bij geen akte', raak.filter(e => !plek.has(e.akteId)));
}

// ── Aktes ──
const oog = (a, party) => a.verborgen
  ? `<button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.akteVisToggle('${escArg(a.key)}',true)" title="${esc(party)} ziet deze akte niet in het logboek">${icon('eye')} Tonen</button>`
  : `<button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.akteVisToggle('${escArg(a.key)}',false)" title="${esc(party)} ziet deze akte in het logboek">${icon('eye-off')} Verbergen</button>`;
const instel = (a) => `<button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.akteBewerk('${escArg(a.key)}')" title="Nummer, dag, titel, banner, samenvatting, documenten, monsters en bereikbaarheid">${icon('settings')} Instellingen</button>`;
const slot = (a, party) => a.verborgen ? `<span class="vn-slot" title="Verborgen voor ${esc(party)}">${icon('lock')}</span>` : '';

function akteRij(a, { open, binnen, party }) {
  const o = open(a.key), k = escArg(a.key);
  return `
    <article class="vn-akterij${o ? ' is-open' : ''}${a.verborgen ? ' is-dicht' : ''}" data-akte="${esc(a.key)}">
      <div class="vn-akterij-kop">
        <button type="button" class="vn-akterij-naam" onclick="window.dmPanel.akteToggle('${k}')" aria-expanded="${o}">
          ${icon('chevron-right')}<b>${esc(a.num ?? '?')}</b><span>${esc(a.titel)}</span>${slot(a, party)}${a.dag ? `<em>${esc(a.dag)}</em>` : ''}
        </button>
        <button type="button" class="dm-btn dm-btn-ghost vn-klein" onclick="window._akteSchrijf('${k}')" title="Schrijven" aria-label="Akte ${esc(a.num ?? '')} schrijven">${icon('feather')}</button>
        <button type="button" class="dm-btn dm-btn-ghost vn-klein" onclick="window.dmPanel.akteSpeel('${k}')" title="Spelen: laadt deze akte in de regie-balk" aria-label="Akte ${esc(a.num ?? '')} spelen">${icon('play')}</button>
      </div>
      ${o ? `<div class="vn-akte-binnen"><div class="vn-knoppen">${instel(a)}${party ? oog(a, party) : ''}</div>${binnen(a.key)}</div>` : ''}
    </article>`;
}

export function aktesHtml({ aktes, nu, loopt, party, open, binnen }) {
  if (!aktes.length) return leeg('Nog geen aktes. Maak er een, of lees een hoofdstuk in.');
  const { hier, straks, geweest } = deelAktes(aktes, nu), o = { open, binnen, party };
  const groep = (kop, l) => l.length ? `<section class="vn-stapel"><h3 class="vn-kop">${kop}</h3>${l.map(a => akteRij(a, o)).join('')}</section>` : '';
  const k = hier && escArg(hier.key);
  return `
    ${hier ? `
    <section class="va-akte vn-hier" data-akte="${esc(hier.key)}">
      ${hier.banner ? `<div class="va-akte-plaat" style="background-image:url('${thumb(hier.banner)}?w=1200');background-position:${esc(hier.focus || 'center')}"></div>` : ''}
      <div class="va-akte-in">
        <span class="va-akte-nr">Akte ${esc(hier.num ?? '?')}${hier.dag ? ` · ${esc(hier.dag)}` : ''}${loopt ? ' <em class="va-loopt">loopt nu</em>' : ''}${slot(hier, party)}</span>
        <h2 class="va-akte-titel">${esc(hier.titel)}</h2>
        <div class="va-knoppen">
          ${loopt ? `<button type="button" class="dm-btn dm-btn-primary" onclick="window._va.verhaal()">${icon('book-open')} Verhaal</button>`
            : `<button type="button" class="dm-btn dm-btn-primary" onclick="window.dmPanel.akteSpeel('${k}')" title="Laadt deze akte in de regie-balk">${icon('play')} Spelen</button>`}
          <button type="button" class="dm-btn dm-btn-ghost" onclick="window._akteSchrijf('${k}')">${icon('feather')} Schrijven</button>
          ${instel(hier)}${party ? oog(hier, party) : ''}
          <button type="button" class="dm-btn dm-btn-ghost" onclick="window.dmPanel.akteToggle('${k}')" aria-expanded="${open(hier.key)}">${icon('scroll-text')} ${open(hier.key) ? 'Script en verslagen dicht' : 'Script en verslagen'}</button>
        </div>
      </div>
    </section>
    ${open(hier.key) ? `<div class="vn-akte-binnen vn-hier-binnen">${binnen(hier.key)}</div>` : ''}` : ''}
    ${groep('Wat nog komt', straks)}${groep(hier ? 'Al gespeeld' : 'Alle aktes', geweest)}`;
}

// ── De zoekbalk bovenin, voor de DM ──
// Geeft per soort hooguit zes treffers: { type, id, naam, bij }.
const GS = [
  ['aktes', 'Aktes', 'clipboard-list'], ['gevechten', 'Encounters', 'crossed-swords'], ['vondsten', 'Vondsten', 'vault'], ['tafels', 'Tafels', 'dice'],
];
export function zoekMeesterkamer(q, { aktes = [], gevechten = [], vondsten = [], tafels = [] }, akteNaam) {
  const naam = window._searchTokens(q).some(w => w.length > 1);     // op één letter staat anders alles in beeld
  const soort = {
    aktes: () => zoekIn(aktes, q, a => [a.titel, `akte ${a.num ?? ''}`, a.dag]).map(a => ({ id: a.key, naam: a.titel, bij: `Akte ${a.num ?? '?'}` })),
    gevechten: () => zoekIn(gevechten, q, gevechtVelden(akteNaam)).map(e => ({ id: e.id, naam: e.name, bij: e.akteId ? akteNaam(e.akteId) : '' })),
    vondsten: () => zoekIn(vondsten.filter(v => !v.sjabloon), q, v => [v.naam, ...(v.items || []).map(i => i.naam)]).map(v => ({ id: v.id, naam: v.naam, bij: [(v.items || []).map(i => i.naam).filter(Boolean).slice(0, 3).join(', '), v.onthuld ? 'onthuld' : ''].filter(Boolean).join(' · ') })),
    tafels: () => zoekIn(tafels, q, t => [t.name]).map(t => ({ id: t.id, naam: t.name, bij: '' })),
  };
  return !naam ? [] : GS.map(([type, kop, icoon]) => ({ kop, icoon, treffers: soort[type]().slice(0, 6).map(t => ({ type, ...t })) })).filter(g => g.treffers.length);
}
