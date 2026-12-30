// ════════════════════════════════════════════════════════════════════════════
//  PRIKBORD — hoe het bord van de party eruitziet
// ════════════════════════════════════════════════════════════════════════════
// Alleen html en rekenwerk; ophalen, slepen en bewaren staat in
// render-relatiemap.js. De kaartjes zijn gewone html en geen svg meer: dan breekt
// een lange naam vanzelf af en volgt een portret zijn focuspunt.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));   // in een inline handler
const ic = (n) => globalThis.window?.icon?.(n) ?? '';

export const BREED = 132, SPELD = 8;           // de speld zit bovenaan, in het midden
export const TOUW = ['#b3261e', '#2b4fae', '#2c7a3d', '#b87a00', '#7a2a92', '#2a1a08'];
export const BRIEF = ['#f3e3a0', '#e9c9a4', '#c9d6a8', '#bcd0d6', '#e2bfc0'];
export const SOORT = {
  personages: ['user', 'Personage'], locaties: ['map-pin', 'Locatie'], organisaties: ['landmark', 'Organisatie'],
  voorwerpen: ['package', 'Voorwerp'], documenten: ['scroll-text', 'Document'],
};

const _hash = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) & 0xffff; return h; };
/** Elk kaartje hangt een beetje scheef, en altijd hetzelfde. */
export const scheef = (id) => (_hash(id) % 9) - 4;
export const kleurVan = (n) => (BRIEF.includes(n.kleur) ? n.kleur : BRIEF[_hash(n.id) % BRIEF.length]);
export const naamVan = (n) => n.entityName || n.text || (n.onbekend ? 'Nog onbekend' : 'Zonder naam');

/** De draad hangt een beetje door; zijn briefje zit in het midden ervan. */
export function draad(a, b) {
  const [ax, ay, bx, by] = [a.x + BREED / 2, a.y + SPELD, b.x + BREED / 2, b.y + SPELD];
  const zak = Math.min(60, Math.hypot(bx - ax, by - ay) * .16), mx = (ax + bx) / 2, my = (ay + by) / 2 + zak;
  // Het stuk draad dat je kunt zien: wat achter een van de twee kaartjes loopt telt niet mee.
  const punt = (t) => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by];
  const achter = (k, [x, y]) => x > k.x - 6 && x < k.x + BREED + 6 && y > k.y - 4 && y < k.y + 158;
  const vrij = Array.from({ length: 41 }, (_, i) => punt(i / 40)).filter(p => !achter(a, p) && !achter(b, p)), [x, y] = vrij[vrij.length >> 1] || punt(.5);
  return { d: `M ${ax} ${ay} Q ${mx} ${my} ${bx} ${by}`, x: Math.round(x), y: Math.round(y) };
}

/** Waar het briefje van een draad past: op de draad als het kan, anders er zo dicht mogelijk naast. Nooit over een kaartje of een ander briefje. */
export function briefjePlek(p, tekst, nodes, bezet = []) {
  const lang = String(tekst).length * 8.4 + 26, b = Math.min(150, lang) / 2, h = Math.ceil(lang / 150) * 10 + 5;
  const vrij = (x, y) => !nodes.some(k => x + b > k.x && x - b < k.x + BREED && y + h > k.y && y - h < k.y + 158) && !bezet.some(o => Math.abs(o.x - x) < o.b + b && Math.abs(o.y - y) < o.h + h);
  for (let r = 0; r <= 260; r += 10) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
    const x = Math.round(p.x + dx * r), y = Math.round(p.y + dy * r); if (vrij(x, y)) return { x, y, b, h };
  }
  return { x: p.x, y: p.y, b, h };
}

/** Het vak waar alles in past. */
export function vak(nodes, hoogte = () => 150) {
  if (!nodes.length) return null;
  const x = Math.min(...nodes.map(n => n.x)), y = Math.min(...nodes.map(n => n.y));
  return { x, y, w: Math.max(...nodes.map(n => n.x)) + BREED - x, h: Math.max(...nodes.map(n => n.y + hoogte(n))) - y };
}

/** Een vrije plek zo dicht mogelijk bij waar je kijkt: een nieuw kaartje hangt nooit over een ander heen. */
export function vrijePlek(nodes, x, y) {
  const vrij = (px, py) => !nodes.some(n => Math.abs(n.x - px) < BREED + 14 && Math.abs(n.y - py) < 168);
  for (let ring = 0; ring < 14; ring++) for (let i = 0; i < Math.max(1, ring * 8); i++) {
    const h = i / Math.max(1, ring * 8) * Math.PI * 2, px = x + Math.cos(h) * ring * 62, py = y + Math.sin(h) * ring * 62;
    if (vrij(px, py)) return { x: Math.round(px), y: Math.round(py) };
  }
  return { x, y };
}

const _plat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Zoeken kijkt naar de naam, je aantekening en wat er op de draden staat. */
export function raak(q, node, edges = []) {
  const w = _plat(q).split(/\s+/).filter(Boolean); if (!w.length) return true;
  const hooi = _plat([naamVan(node), node.text, node.notes, ...edges.filter(e => e.from === node.id || e.to === node.id).map(e => e.label)].join(' '));
  return w.every(x => hooi.includes(x));
}

const _beeld = (n, src) => (n.beeld ? `<img src="${esc(src(n.beeld))}" alt="" draggable="false" loading="lazy"${n.focus ? ` style="object-position:${esc(n.focus)}"` : ''} onerror="this.remove()">` : '');

export function kaartHtml(n, { sel, dof, van, src } = {}) {
  const klas = `${sel ? ' is-sel' : ''}${dof ? ' is-dof' : ''}${van ? ' is-van' : ''}`;
  const plek = `left:${n.x}px;top:${n.y}px;--scheef:${scheef(n.id)}deg`, merk = n.notes ? `<span class="pk-merk" title="Met aantekening">${ic('feather')}</span>` : '';
  if (!n.entityId) return `<div class="pk-kaart pk-brief${klas}" data-id="${esc(n.id)}" tabindex="0" role="button" style="${plek};--brief:${kleurVan(n)}">
    <i class="pk-plak"></i><div class="pk-tekst">${esc(naamVan(n))}</div>${merk}</div>`;
  return `<div class="pk-kaart pk-foto${klas}${n.entityDeceased ? ' is-dood' : ''}" data-id="${esc(n.id)}" tabindex="0" role="button" style="${plek}">
    <i class="pk-speld"></i><div class="pk-beeld">${ic(n.onbekend ? 'eye-off' : (SOORT[n.entityType] || ['hexagon'])[0])}${_beeld(n, src)}</div>
    <div class="pk-naam">${esc(naamVan(n))}</div>${merk}</div>`;
}

export function dradenHtml(edges, nodes, sel) {
  const van = new Map(nodes.map(n => [n.id, n])), goed = edges.filter(e => van.has(e.from) && van.has(e.to)).map(e => ({ e, p: draad(van.get(e.from), van.get(e.to)) })), bezet = [];
  for (const g of goed) if (g.e.label) bezet.push(g.l = briefjePlek(g.p, g.e.label, nodes, bezet));
  return {
    svg: goed.map(({ e, p }) => `<g class="pk-draad${sel === e.id ? ' is-sel' : ''}" data-draad="${esc(e.id)}"><path class="pk-schaduw" d="${p.d}"/><path class="pk-touw" d="${p.d}" stroke="${esc(e.color || TOUW[0])}"/><path class="pk-raak" d="${p.d}"/></g>`).join(''),
    briefjes: goed.filter(({ e }) => e.label).map(({ e, l: p }) => `<div class="pk-label${sel === e.id ? ' is-sel' : ''}" data-draad="${esc(e.id)}" style="left:${p.x}px;top:${p.y}px;--touw:${esc(e.color || TOUW[0])}">${esc(e.label)}</div>`).join(''),
  };
}

const stalen = (lijst, nu, doe, wat) => `<div class="pk-stalen">${lijst.map((k, i) => `<button type="button" class="pk-staal${k === nu ? ' is-aan' : ''}" style="background:${k}" aria-label="${wat} ${i + 1}" aria-pressed="${k === nu}" onclick="${doe}('${k}')"></button>`).join('')}</div>`;

export function paneelHtml(bord, sel, { src } = {}) {
  const e = bord.edges.find(x => x.id === sel), naam = (id) => { const n = bord.nodes.find(x => x.id === id); return n ? naamVan(n) : ''; };
  const sluit = `<button type="button" class="pk-dicht" aria-label="Sluiten" onclick="window._pb.kies(null)">${ic('x')}</button>`;
  if (e) return `${sluit}<div class="pk-kop"><b>${esc(naam(e.from))}</b><span>${ic('link')}</span><b>${esc(naam(e.to))}</b></div>
    <label class="pk-veld"><span>Wat verbindt ze?</span><input class="dm-input" id="pb-label" maxlength="80" value="${esc(e.label)}" oninput="window._pb.typ('edge','${escArg(e.id)}','label',this.value)"></label>
    <div class="pk-veld"><span>Kleur van het touw</span>${stalen(TOUW, e.color || TOUW[0], 'window._pb.touw', 'Touw')}</div>
    <button type="button" class="dm-btn dm-btn-danger dm-btn-sm pk-weg" onclick="window._pb.weg()">${ic('trash')} Draad weghalen</button>`;
  const n = bord.nodes.find(x => x.id === sel); if (!n) return '';
  const draden = bord.edges.filter(x => x.from === n.id || x.to === n.id);
  return `${sluit}${n.entityId ? `<div class="pk-wie"><div class="pk-groot">${ic((SOORT[n.entityType] || ['hexagon'])[0])}${_beeld(n, src)}</div>
      <div class="pk-titel">${esc(naamVan(n))}</div><div class="pk-soort">${esc((SOORT[n.entityType] || ['', ''])[1])}${n.entityDeceased ? ' · overleden' : ''}</div></div>
      ${n.onbekend ? '' : `<button type="button" class="dm-btn dm-btn-ghost dm-btn-sm" onclick="window._pb.open()">${ic('arrow-up-right')} Kaartje openen</button>`}`
    : `<label class="pk-veld"><span>Op het briefje</span><textarea class="dm-input" id="pb-text" rows="3" maxlength="240" oninput="window._pb.typ('node','${escArg(n.id)}','text',this.value)">${esc(n.text)}</textarea></label>
      <div class="pk-veld"><span>Kleur</span>${stalen(BRIEF, kleurVan(n), 'window._pb.kleur', 'Papier')}</div>`}
    <label class="pk-veld"><span>Aantekening van de party</span><textarea class="dm-input" id="pb-notes" rows="4" oninput="window._pb.typ('node','${escArg(n.id)}','notes',this.value)">${esc(n.notes)}</textarea></label>
    ${draden.length ? `<div class="pk-veld"><span>Draden</span>${draden.map(x => `<button type="button" class="pk-naar" style="--touw:${esc(x.color || TOUW[0])}" onclick="window._pb.kies('${escArg(x.id)}')"><b>${esc(naam(x.from === n.id ? x.to : x.from))}</b>${x.label ? `<i>${esc(x.label)}</i>` : ''}</button>`).join('')}</div>` : ''}
    <button type="button" class="dm-btn dm-btn-danger dm-btn-sm pk-weg" onclick="window._pb.weg()">${ic('trash')} Van het bord halen</button>`;
}

export const leegHtml = () => `<div class="pk-leeg"><b>Het bord is nog leeg</b><p>Prik een kaartje van iemand die jullie kennen, of schrijf een briefje. Span daarna draden tussen wie bij wie hoort.</p>
  <button type="button" class="dm-btn dm-btn-primary" onclick="window._pb.erbij()">${ic('plus')} Eerste kaartje</button></div>`;

/** De kiezer: zoeken door alles wat de party kent, met wat er al hangt eruit gelaten. */
export function kiezerRijen(lijst, q, src) {
  const w = _plat(q).split(/\s+/).filter(Boolean), l = lijst.filter(e => w.every(x => _plat(e.name).includes(x)));
  if (!l.length) return `<p class="pk-niets">${lijst.length ? 'Niets gevonden.' : 'Alles wat jullie kennen hangt al op het bord.'}</p>`;
  return l.slice(0, 60).map(e => `<button type="button" class="pk-rij" data-id="${esc(e.id)}" data-type="${esc(e.type)}"><span class="pk-rij-beeld">${ic((SOORT[e.type] || ['hexagon'])[0])}${_beeld(e, src)}</span><span><b>${esc(e.name)}</b><i>${esc((SOORT[e.type] || ['', ''])[1])}</i></span></button>`).join('')
    + (l.length > 60 ? `<p class="pk-niets">Nog ${l.length - 60}. Typ een stukje van de naam.</p>` : '');
}
