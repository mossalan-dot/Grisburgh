// ════════════════════════════════════════════════════════════════════════════
//  DE NASLAG — de tabbladen, het kompas en de rij met subclasses
// ════════════════════════════════════════════════════════════════════════════
// Dit bestand tekent en deelt in; het haalt niets op. `render-vaardigheden.js`
// levert de gegevens en hangt de knoppen eraan (`window._nb`). De kop zelf is die
// van het archief (`kaartenbak.js`): dezelfde balk, met een eigen lijst.

const icon = (n, o) => globalThis.window?.icon?.(n, o) || '';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// In een inline handler decodeert de browser eerst het attribuut: dus eerst voor JS, dan voor HTML.
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' '));
const _nl = (a, b) => String(a).localeCompare(String(b), 'nl', { sensitivity: 'base', numeric: true });

/** De voorpagina hoort bij de balk, met een eigen naam: `''` is geen tabblad. */
export const BEGIN = 'naslag';
export const lijst = (deuren) => [{ id: BEGIN, label: 'Overzicht', icoon: 'award', begin: true },
  ...deuren.map(d => ({ id: d.id, label: d.label, icoon: d.icoon }))];

// ── Indelen ─────────────────────────────────────────────────────────────────
// Alleen waar de lijst zelf het antwoord is. Een class heeft zijn eigen volgorde
// (op level), en bij de conditions zijn de soorten al knoppen.
export const INDELING = {
  background: [['naam', 'Naam'], ['boek', 'Boek']],
  feats:      [['naam', 'Naam'], ['soort', 'Soort'], ['boek', 'Boek']],
  conditions: [['naam', 'Naam']],
};
export const wijze = (deur, wil) => {
  const k = INDELING[deur]; if (!k) return '';
  return k.some(([v]) => v === wil) ? wil : k[0][0];
};
export const letter = (naam) => {
  const c = String(naam || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] || '';
  return /[a-z]/i.test(c) ? c.toUpperCase() : '#';
};

/** In welke groep hoort dit kaartje? `h` levert wat alleen de app weet: het boek en de soort feat. */
export function groepVan(w, it, h = {}) {
  if (w === 'boek') return h.boek?.(it) || ZONDER;
  if (w === 'soort') return h.soort?.(it) || 'Overig';
  return letter(it.naam);
}
const ZONDER = 'Zonder boek';
/** Dezelfde kaartjes, gesorteerd zoals je ze ziet liggen. Zonder boek komt achteraan. */
export function schik(w, items, h) {
  const g = new Map(items.map(it => [it, groepVan(w, it, h)]));
  const los = (it) => g.get(it) === ZONDER || g.get(it) === '#';
  return items.sort((a, b) => los(a) - los(b) || _nl(g.get(a), g.get(b)) || _nl(a.naam, b.naam));
}

/** De strook onder de kop: hoe het ligt en waar je heen kunt springen. */
export function strook({ deur, nu, groepen }) {
  const k = INDELING[deur] || [];
  return `${k.length > 1 ? `<label class="kb-indeling"><span>Op</span><select onchange="window._nb.indeling(this.value)">${
    k.map(([v, l]) => `<option value="${v}"${v === nu ? ' selected' : ''}>${l.toLowerCase()}</option>`).join('')}</select></label>` : ''}
    ${groepen.length > 1 ? `<div class="kb-sprongen${nu === 'naam' ? ' kb-sprongen--letters' : ''}">${groepen.map((g, i) =>
      `<button type="button" onclick="window._nb.spring(${i})">${esc(g)}</button>`).join('')}</div>` : ''}`;
}

// ── Het kompas ──────────────────────────────────────────────────────────────
/** Binnen een class, species of background: terug naar allemaal, of meteen door naar een ander. */
export function kompas({ label, namen, nu }) {
  const i = namen.indexOf(nu), n = namen.length;
  const buur = (stap, ic, woord) => {
    if (n < 2) return '';
    const naam = namen[(i + stap + n) % n];
    return `<button type="button" class="nb-stap" title="${esc(naam)}" aria-label="${woord}: ${esc(naam)}"
      onclick="window._nb.bron('${escArg(naam)}')">${icon(ic)}</button>`;
  };
  return `<button type="button" class="nb-terug" onclick="window._nb.bron(null)">${icon('chevron-left')} Alle ${esc(label.toLowerCase())}</button>
    <span class="nb-kompas">${buur(-1, 'chevron-left', 'Vorige')}
      <select aria-label="Kies uit ${esc(label.toLowerCase())}" onchange="window._nb.bron(this.value)">${
        namen.map(x => `<option${x === nu ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      ${buur(1, 'chevron-right', 'Volgende')}</span>`;
}

/** Een kleur die op perkament te zien is. Een White dragonborn is echt wit, en dan zag je zijn kaartjes niet. */
export function zichtbaar(kleur) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(kleur || '').trim());
  if (!m) return kleur;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  return .2126 * r + .7152 * g + .0722 * b > 205 ? '#8d8672' : kleur;
}

// ── De tweede laag ──────────────────────────────────────────────────────────
/**
 * Alle subclasses (of varianten) naast elkaar, aan te tikken. Hij staat bóven de
 * kaarten: wat je aantikt verschijnt eronder, dus de knop blijft liggen waar hij
 * lag. `elders` is wat deze campagne nog niet heeft; dat zit achter één knop.
 */
export function subrij({ eigen, elders = [], woord, dm = false, open = false }) {
  if (!eigen.length && !elders.length) return '';
  const uit = open || !eigen.length;
  // **Eén rij, en je bladert.** Met tien subclasses liep de rij over vier
  // regels en at hij het halve scherm op voordat je ook maar één kaart zag.
  // Hij staat nu op één regel die opzij schuift, met een pijl aan weerskanten;
  // die verbergen zichzelf als er niets te schuiven valt (`_subPijlen`).
  return `<div class="nb-subrij">
    <button type="button" class="nb-subrij-pijl" data-kant="-1" tabindex="-1" aria-hidden="true"
      title="Terug" onclick="window._nb.subBlader(this, -1)">${icon('chevron-left')}</button>
    <div class="nb-subs" role="group" aria-label="${esc(woord)}" onscroll="window._nb.subPijlen(this)">
    ${eigen.map(r => `<button type="button" class="nb-sub${r.aan ? ' is-aan' : ''}" style="--nb-verf:${esc(r.kleur)}" data-sub="${esc(r.naam)}"
      aria-pressed="${!!r.aan}" onclick="window.vaardigheden.subToggle('${escArg(r.naam)}')">
      ${r.beeld ? `<i class="nb-sub-beeld" style="background-image:url('${esc(r.beeld)}')"></i>` : '<i class="nb-sub-stip"></i>'}
      <span>${esc(r.naam)}</span>${r.code ? `<small title="${esc(r.boek || '')}">${esc(r.code)}</small>` : ''}</button>`).join('')}
    ${uit ? elders.map(r => `<span class="nb-sub nb-sub--elders">
      <button type="button" title="${esc(r.boek ? `${r.boek}: de tekst staat in het boek` : 'De tekst staat in het boek')}" onclick="window.open(window.app.bronLink('${escArg(r.naam)}','${r.variant ? 'species' : 'subclass'}'),'_blank')">
        <span>${esc(r.naam)}</span>${r.code ? `<small>${esc(r.code)}</small>` : ''}</button>
      ${dm ? `<button type="button" class="nb-sub-erbij" title="Zet ${esc(r.naam)} in deze campagne" aria-label="Zet ${esc(r.naam)} in deze campagne"
        onclick="window._nb.erbij('${escArg(r.naam)}')">${icon('plus')}</button>` : ''}</span>`).join('') : ''}
    ${elders.length && eigen.length ? `<button type="button" class="nb-sub nb-sub--meer" aria-expanded="${uit}" onclick="window._nb.elders()">${
      uit ? 'Minder tonen' : `Nog ${elders.length} uit andere boeken`}</button>` : ''}
    </div>
    <button type="button" class="nb-subrij-pijl" data-kant="1" tabindex="-1" aria-hidden="true"
      title="Verder" onclick="window._nb.subBlader(this, 1)">${icon('chevron-right')}</button>
  </div>`;
}

// ── Knoppen die je ergens heen brengen ──────────────────────────────────────
/** Classes, subclasses en species die zelf zo heten: die zijn geen kaartje in het raster. */
export function houders(rijen) {
  return rijen.length ? `<div class="nb-houders">${rijen.map(r => `<button type="button" class="nb-houder" style="--nb-verf:${esc(r.kleur)}"
    onclick="window._nb.ga('${r.groep}','${escArg(r.naam)}','${escArg(r.sub || '')}')">${icon(r.icoon)}
    <span><b>${esc(r.sub || r.naam)}</b><small>${esc(r.onder)}</small></span></button>`).join('')}</div>` : '';
}
/** Boven de deuren, voor een speler: waar zijn eigen personage uit bestaat. */
export const vanJou = (rijen) => (rijen.length
  ? `<section class="nb-jij"><h2>Jouw personage</h2>${houders(rijen)}</section>` : '');

/** Niets gevonden is alleen eerlijk als je er ook bij zegt waar het wél staat. */
export function leeg({ zoek, waar, elders }) {
  return `<div class="nb-leeg"><p>Niets gevonden${zoek ? ` voor \u201C${esc(zoek)}\u201D` : ''}${waar ? ` bij ${esc(waar)}` : ''}.</p>${
    elders.length ? `<div><span>Wel bij</span>${elders.map(t => `<button type="button" onclick="window._nb.naar('${t.id}')">${icon(t.icoon)} ${esc(t.label)} <b>${t.n}</b></button>`).join('')}</div>` : ''}</div>`;
}
