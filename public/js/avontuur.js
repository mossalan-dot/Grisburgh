/**
 * avontuur.js — het logboek en het missiebord, getekend.
 *
 * Geeft alleen html terug en haalt niets op: render-archief.js levert de gegevens en houdt bij wat
 * er openstaat. Het logboek is een boek: links wat erin staat, rechts één akte die je leest.
 */
const W = () => globalThis.window || {};
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escArg = s => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n'));
const ic = (n, o) => W().icon?.(n, o) ?? '';

const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
/** `2026-07-20` wordt *20 juli 2026*. Wat geen datum is blijft staan zoals het er staat. */
export function datum(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m && MAAND[+m[2] - 1] ? `${+m[3]} ${MAAND[+m[2] - 1]} ${m[1]}` : String(iso || '');
}

/** De aktes met een verslag erin, de laatste voorop. Wat bij geen akte hoort staat onderaan. */
export function volgorde(sleutels, hk) {
  const nr = k => hk[k]?.num ?? -1;
  return [...new Set(sleutels)].sort((a, b) => nr(b) - nr(a));
}

/** Een stukje tekst rond het eerste woord dat je zocht. */
export function knipsel(tekst, woorden, norm = x => String(x).toLowerCase()) {
  const kaal = String(tekst || '').replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/[*_#=~]+/g, '').replace(/\s+/g, ' ').trim();
  const n = norm(kaal), plek = woorden.map(w => n.indexOf(w)).filter(i => i >= 0);
  // Vallen er bij het normaliseren tekens weg, dan klopt de plek niet meer precies: ruim knippen.
  const van = plek.length ? Math.max(0, Math.min(...plek) - 60) : 0;
  const begin = van ? kaal.indexOf(' ', van) + 1 : 0;
  return `${begin ? '… ' : ''}${kaal.slice(begin, begin + 190)}${kaal.length > begin + 190 ? '…' : ''}`;
}

// ── Het logboek ─────────────────────────────────────────────────────────────
/** Wat erin staat. `rijen`: [{ key, num, titel, dag, n, dicht }]. */
export function inhoudHtml({ rijen, open, zoek, extra, hulp }) {
  const hier = rijen.find(r => r.key === open), x = extra.find(e => e.key === open);
  const naam = hier ? `${hier.num != null ? `Akte ${esc(hier.num)} · ` : ''}${esc(hier.titel)}` : esc(x?.naam || 'Inhoud');
  return `
    <div class="av-balk"><label class="av-zoek">${ic('search')}<input type="search" id="av-zoek" value="${esc(zoek)}" autocomplete="off" aria-label="Zoeken in het logboek" placeholder="Zoeken in het logboek" oninput="window._logboekSearch(this.value)"></label>${hulp}</div>
    <button type="button" class="av-wissel" aria-expanded="false" aria-controls="av-lijst" onclick="window._logboekInhoud()"><span>${naam}</span>${ic('chevron-right')}</button>
    <div class="av-lijst" id="av-lijst">
      ${rijen.map(r => `<button type="button" class="av-akte${r.key === open ? ' is-hier' : ''}${r.dicht ? ' is-dicht' : ''}"${r.key === open ? ' aria-current="true"' : ''} onclick="window._logboekNaar('${escArg(r.key)}')">
        <b>${esc(r.num ?? '')}</b><span>${esc(r.titel)}${r.dag ? `<small>${esc(r.dag)}</small>` : ''}</span>${r.dicht ? ic('lock', { title: 'Verborgen voor deze party' }) : ''}</button>`).join('')}
      ${extra.length ? `<div class="av-extra">${extra.map(e => `<button type="button" class="av-akte${e.key === open ? ' is-hier' : ''}" onclick="window._logboekNaar('${escArg(e.key)}')">${ic(e.icoon)}<span>${esc(e.naam)}</span>${e.n ? `<em>${esc(e.n)}</em>` : ''}</button>`).join('')}</div>` : ''}
    </div>`;
}

/** De kop van een akte, met de samenvatting die de DM voor de spelers schreef. */
export function akteKop({ key, num, titel, dag, banner, focus, kort, dm }) {
  return `
    <header class="av-kop${banner ? '' : ' is-kaal'}"${banner ? ` style="background-image:url('${esc(banner)}');background-position:${esc(focus || '50% 30%')}"` : ''}>
      ${num != null ? `<span class="av-kop-nr">Akte ${esc(num)}${dag ? ` · ${esc(dag)}` : ''}</span>` : ''}<h2>${esc(titel)}</h2>
      ${dm ? `<button type="button" class="dm-btn dm-btn-ghost av-kop-knop" onclick="window._editAkte('${escArg(key)}')">${ic('settings')} Instellingen</button>` : ''}
    </header>
    ${kort ? `<div class="av-kort av-tekst">${kort}</div>` : ''}`;
}

/** Eén verslag, uitgeschreven. `fotos`: [{ id, bij, dicht, src }], `wie`: [{ naam, nieuw, soort, id, src }]. */
export function verslagHtml({ id, titel, op, citaat, tekst, fotos, wie, dm, dicht, notitie }) {
  return `
  <section class="av-verslag${dicht ? ' is-dicht' : ''}" id="av-v-${esc(id)}">
    <div class="av-verslag-kop"><div>${op ? `<span class="av-datum">${esc(op)}</span>` : ''}<h3>${esc(titel)}</h3></div>
      ${dm ? `<div class="av-knoppen">
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._terugblikSpeel?.('${escArg(id)}', false)" title="Speelt dit verslag af op het tafelscherm">${ic('hourglass')} Terugblik</button>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._terugblikSpeel?.('${escArg(id)}', true)" title="Bekijk de terugblik zelf" aria-label="Bekijk de terugblik zelf">${ic('eye')}</button>
        <button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._openSessieEditor('${escArg(id)}')">${ic('pencil')} Bewerken</button></div>` : ''}</div>
    ${dicht ? `<p class="av-slot">${ic('lock')} Je spelers zien dit verslag nog niet.</p>` : ''}
    ${citaat ? `<blockquote class="av-citaat">${citaat}</blockquote>` : ''}
    ${fotos.length ? `<div class="av-fotos" data-n="${Math.min(fotos.length, 4)}">${fotos.map((f, i) => `<figure class="av-foto${f.dicht ? ' is-dicht' : ''}" style="--draai:${[-1.4, 1.1, -.6, 1.7][i % 4]}deg">
      <button type="button" class="av-foto-knop" onclick="window._logboekFoto('${escArg(id)}',${i})" aria-label="${esc(f.bij || 'Plaat')} groot bekijken"><img src="${esc(f.src)}" alt="${esc(f.bij)}" loading="lazy" onerror="this.closest('.av-foto').hidden=true"></button>
      ${f.bij ? `<figcaption>${esc(f.bij)}</figcaption>` : ''}
      ${dm ? `<button type="button" class="av-foto-oog" onclick="window._logboekFotoOog('${escArg(id)}','${escArg(f.id)}',${!!f.dicht})" title="${f.dicht ? 'Verborgen voor je spelers. Tik om te tonen.' : 'Zichtbaar voor je spelers. Tik om te verbergen.'}" aria-label="${f.dicht ? 'Tonen aan je spelers' : 'Verbergen voor je spelers'}">${ic(f.dicht ? 'lock' : 'eye')}</button>` : ''}</figure>`).join('')}</div>` : ''}
    ${tekst ? `<div class="av-tekst">${tekst}</div>` : ''}
    ${wie.length ? `<div class="av-wie">${wie.map(w => {
      const in_ = `<span class="av-gezicht">${w.src ? `<img src="${esc(w.src)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${ic(w.icoon)}</span><span>${esc(w.naam)}${w.nieuw ? '<small>nieuw</small>' : ''}</span>`;
      return w.id ? `<button type="button" class="av-mens" onclick="window._openDetail('${escArg(w.soort)}','${escArg(w.id)}')">${in_}</button>` : `<span class="av-mens">${in_}</span>`; }).join('')}</div>` : ''}
    ${notitie === null ? '' : `<label class="av-notitie"><span>${ic('feather')} Mijn aantekening <em data-stand></em></span><textarea rows="1" data-notitie="${esc(id)}">${esc(notitie)}</textarea></label>`}
  </section>`;
}

/** Onderaan: verder bladeren. `eerder` en `later` zijn rijen uit de inhoud. */
export function bladerHtml(eerder, later) {
  const k = (r, zegt, cls, pijl) => r ? `<button type="button" class="av-verder ${cls}" onclick="window._logboekNaar('${escArg(r.key)}')">${pijl === 'l' ? ic('chevron-left') : ''}<span><small>${zegt}</small>${esc(r.titel)}</span>${pijl === 'r' ? ic('chevron-right') : ''}</button>` : '<span></span>';
  return eerder || later ? `<nav class="av-blader" aria-label="Verder bladeren">${k(eerder, 'Hiervoor', '', 'l')}${k(later, 'Hierna', 'is-later', 'r')}</nav>` : '';
}

export const trefferHtml = ({ id, akte, titel, op, stuk }) => `
  <button type="button" class="av-treffer" onclick="window._logboekNaar('${escArg(akte.key)}','${escArg(id)}')"><small>${esc(akte.naam)}${op ? ` · ${esc(op)}` : ''}</small><b>${esc(titel)}</b><span>${esc(stuk)}</span></button>`;

// ── Het missiebord ──────────────────────────────────────────────────────────
export const KOLOMMEN = [
  { key: 'verborgen',     naam: 'Verborgen',     icoon: 'lock',      dm: true },
  { key: 'aangevraagd',   naam: 'Aangevraagd',   icoon: 'hourglass', dm: true },
  { key: 'actief',        naam: 'Beschikbaar',   icoon: 'pin' },
  { key: 'in-uitvoering', naam: 'In uitvoering', icoon: 'swords' },
  { key: 'voltooid',      naam: 'Voltooid',      icoon: 'check' },
  { key: 'mislukt',       naam: 'Mislukt',       icoon: 'x' },
];
// De knop op een briefje: wat er dan gebeurt, en waar het briefje heen gaat. Mislukken doe je door te
// slepen of in het venster; dat is geen stap waar je per ongeluk op wilt tikken.
export const STAP = {
  verborgen:       { naar: 'actief',        doe: 'Ophangen' },
  aangevraagd:     { naar: 'in-uitvoering', doe: 'Gunnen' },
  actief:          { naar: 'in-uitvoering', doe: 'Starten' },
  'in-uitvoering': { naar: 'voltooid',      doe: 'Afronden' },
};

/** De kolommen die deze kijker nodig heeft. Een speler ziet geen lege kolom voor wat er nooit gebeurde. */
export const kolommen = (quests, dm) => KOLOMMEN.filter(k => dm || (!k.dm && (['actief', 'in-uitvoering'].includes(k.key) || quests.some(q => q.status === k.key))));

/** Hoe lang iets al ligt. Een verzoek van een week is iets anders dan een van net. */
export function sinds(iso, nu = Date.now()) {
  const min = Math.round((nu - new Date(iso).getTime()) / 60000);
  if (!iso || Number.isNaN(min)) return '';
  if (min < 2) return 'net';
  if (min < 60) return `${min} minuten geleden`;
  if (min < 1440) return `${Math.round(min / 60)} uur geleden`;
  const d = Math.round(min / 1440);
  return d === 1 ? 'gisteren' : `${d} dagen geleden`;
}

const getal = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) & 0xffff; return h; };
/** Wat je ervoor krijgt, in woorden. */
export function beloning(q, geld = W().formatCl || (c => `${c}`)) {
  const v = q.valuta || {}, cl = (+v.fl || 0) * 100 + (+v.kn || 0) * 10 + (+v.cl || 0);
  return [cl ? geld(cl) : '', q.factieId && q.renownBeloning > 0 ? `${q.renownBeloning} Renown` : ''].filter(Boolean).join(' en ');
}

export function briefje(q, { dm, akte, gever, factie }) {
  const h = getal(q.id), loon = beloning(q), stap = dm && STAP[q.status];
  return `
  <article class="quest-card quest-card--${esc(q.status)}" data-qid="${esc(q.id)}" data-papier="${h % 3}" style="transform:rotate(${(((h % 9) - 4) * .35).toFixed(2)}deg)"${dm ? ' draggable="true"' : ''}>
    <button type="button" class="mb-open" onclick="window._questOpen('${escArg(q.id)}')"><span class="mb-titel">${esc(q.title)}</span>
      ${q.description ? `<span class="mb-tekst">${esc(q.description)}</span>` : ''}</button>
    ${gever ? `<div class="mb-regel mb-gever">${gever.src ? `<img src="${esc(gever.src)}" alt="" loading="lazy" onerror="this.remove()">` : ic('user')}<span>${esc(gever.naam)}</span></div>` : ''}
    ${q.factieId ? `<div class="mb-regel">${ic('landmark')}<span>${esc(factie || 'Factie-missie')}</span></div>` : ''}
    ${loon ? `<div class="mb-regel mb-loon">${ic('coins')}<span>${esc(loon)}</span></div>` : ''}
    ${dm && akte ? `<div class="mb-regel mb-akte">${ic('book-open')}<span>${esc(akte)}</span></div>` : ''}
    ${dm && q.door ? `<div class="mb-regel mb-door">${ic('hourglass')}<span>${esc(q.door)}, ${esc(sinds(q.opTijd))}</span></div>` : ''}
    ${stap ? `<button type="button" class="mb-stap" onclick="window._questStap('${escArg(q.id)}')">${stap.doe} ${ic('chevron-right')}</button>` : ''}
    ${q.status === 'voltooid' || q.status === 'mislukt' ? `<span class="mb-stempel" aria-hidden="true">${q.status === 'voltooid' ? 'Voltooid' : 'Mislukt'}</span>` : ''}
  </article>`;
}

export function missiebordHtml({ quests, dm, kolom, bij, hulp }) {
  const k = kolommen(quests, dm), van = (key) => quests.filter(q => q.status === key);
  return `
  <div class="mb">
    <div class="mb-kop"><h2>${ic('target')} Missies</h2>${dm ? `<button type="button" class="dm-btn dm-btn-primary" onclick="window._questNew('actief')">${ic('plus')} Nieuwe missie</button>` : ''}${hulp}</div>
    <div class="prikbord-strip" role="tablist" aria-label="Kolom kiezen">${k.map(c => `<button type="button" role="tab" class="prikbord-strip-knop${c.key === kolom ? ' is-actief' : ''}" aria-selected="${c.key === kolom}" data-naar="${c.key}" onclick="window._prikbordNaar('${c.key}')">${c.naam}${van(c.key).length ? ` <b>${van(c.key).length}</b>` : ''}</button>`).join('')}</div>
    <div class="prikbord" data-kolom="${esc(kolom)}">${k.map(c => { const l = van(c.key); return `
      <section class="prikbord-col${l.length ? '' : ' is-leeg'}" data-status="${c.key}">
        <div class="mb-bordje"><h3>${ic(c.icoon)} ${c.naam}</h3>${l.length ? `<b>${l.length}</b>` : ''}${dm ? `<button type="button" onclick="window._questNew('${c.key}')" title="Nieuwe missie bij ${c.naam}" aria-label="Nieuwe missie bij ${c.naam}">${ic('plus')}</button>` : ''}</div>
        <div class="prikbord-col-cards">${l.map(q => briefje(q, { dm, ...bij(q) })).join('') || `<p class="mb-leeg">${c.key === 'actief' && !dm ? 'Er hangt nog niets. Vraag eens rond in de stad.' : 'Niets'}</p>`}</div>
      </section>`; }).join('')}</div>
  </div>`;
}

/** Een missie van dichtbij, voor een speler. */
export function missieHtml(q, { gever, factie, akte }) {
  const loon = beloning(q), st = KOLOMMEN.find(k => k.key === q.status);
  const rij = (i, a, b) => b ? `<div class="mb-rij">${ic(i)}<dt>${a}</dt><dd>${esc(b)}</dd></div>` : '';
  return `<div class="mb-groot"><p class="mb-groot-tekst">${esc(q.description || 'Meer weten jullie er nog niet van.').replace(/\n/g, '<br>')}</p>
    <dl>${rij('user', 'Van', gever?.naam)}${rij('landmark', 'Factie', q.factieId ? factie || 'Een factie' : '')}${rij('coins', 'Beloning', loon)}${rij('book-open', 'Akte', akte)}${rij(st?.icoon || 'hourglass', 'Stand', q.status === 'aangevraagd' ? 'Aangevraagd, wacht op antwoord' : st?.naam)}</dl>
    ${q.factieId && q.status === 'actief' ? `<button type="button" class="dm-btn dm-btn-primary" onclick="window._questVraag('${escArg(q.id)}',this)">${ic('mail')} Vraag deze missie aan</button>` : ''}</div>`;
}
