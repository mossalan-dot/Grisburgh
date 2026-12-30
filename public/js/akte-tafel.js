// De schrijftafel van een akte: wat staat er, en wat hoort waar.
//
// Weet niets van een scherm; er komt een string of een lijst uit. Vier dingen: de tekst in kleur,
// de rode draad (wat zit er in welke sectie en wat is nog niet af), zoeken, en invoegen met `/`.
// Het venster eromheen zit in akte-schrijven.js.

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Teken voor teken plat, dus even lang als het origineel: een plek in de een is een plek in de ander.
export const plat = (s) => Array.from({ length: String(s ?? '').length }, (_, i) => String(s)[i].normalize('NFD')[0].toLowerCase()).join('');

export const CALLOUT = /^>\s*\[!([a-z-]+)\]\s*(.*)$/i;
const KOP = /^(#{1,6})\s+(.*)$/;
const NAAM = /(^|[^!])\[\[([^[\]]+)\]\]/g;
const EMBED = /!\[\[([^\]]+)\]\]/g;

// ── Wat je kunt invoegen ──
// Eén lijst voor de knop, de `/` en de sneltoetsen. `zoek` zijn andere woorden voor hetzelfde,
// `bron` betekent dat je er iets uit de campagne bij kiest, `vrij` dat wat je erachter typt meegaat.
export const INVOEG_MENU = [
  { groep: 'Tekst', items: [
    { id: 'kop',       label: 'Sectie',        zoek: 'kop scene hoofdstuk', vrij: true, icon: 'scroll-text', toets: 'S', hint: 'Een nieuwe sectie (##)' },
    { id: 'lijst',     zoek: 'opsomming', label: 'Lijst',         icon: 'clipboard-list', toets: 'L', hint: 'Opsomming; Enter maakt de volgende regel' },
    { id: 'lijst-nr',  label: 'Genummerd',     icon: 'clipboard-list', toets: 'N', hint: 'Een reeks die op volgorde gebeurt' },
    { id: 'citaat',    zoek: 'lied inscriptie', label: 'Citaat',        icon: 'quote',       toets: 'Q', hint: 'Aangehaalde tekst — een lied, een inscriptie' },
    { id: 'breuk',     zoek: 'scenebreuk lijn', label: 'Scènebreuk',    icon: 'minus',       toets: 'H', hint: 'Een sprong in tijd of plaats' },
    { id: 'tabel-md',  label: 'Tabel',         icon: 'square',      toets: 'T', hint: 'Een tabel met koppen' },
    { id: 'voorlezen', zoek: 'boxed', label: 'Voorlezen',     icon: 'quote',       toets: 'V', hint: 'Wat je letterlijk voorleest — met knop naar het tafelscherm' },
    { id: 'dm',        zoek: 'dm geheim', label: 'Notitie',       icon: 'eye-off',     toets: 'D', hint: 'Alleen voor jou' },
    { id: 'check',     zoek: 'dc save', vrij: true, label: 'Check',         icon: 'target',      toets: 'C', hint: 'Een DC als aantekening' },
  ]},
  { groep: 'Verwijzen', items: [
    { id: 'kaartje',   zoek: 'naam npc personage locatie', bron: true, label: 'Kaartje',       icon: 'user',        toets: 'K', hint: 'Verwijs naar een kaartje — [[Naam]]' },
    { id: 'beeld',     zoek: 'afbeelding foto plaat', label: 'Beeld',         icon: 'image',       toets: 'B', hint: 'Een afbeelding uit de bibliotheek' },
    { id: 'kaart',     zoek: 'dungeon kaart', bron: true, label: 'Plattegrond',   icon: 'castle',      toets: 'P', hint: 'Een dungeonkaart om te openen' },
    { id: 'kamer',     bron: true, label: 'Kamer',         icon: 'door-open',   toets: 'A', hint: 'Eén kamer onthullen' },
  ]},
  { groep: 'Gebeurt er iets', items: [
    { id: 'gevecht',   zoek: 'encounter combat', bron: true, label: 'Gevecht',       icon: 'swords',      toets: 'G', hint: 'Een encounter die je hier start' },
    { id: 'tabel',     zoek: 'tafel rollen', bron: true, label: 'Worptabel',     icon: 'dice',        toets: 'W', hint: 'Een tabel uit de campagne om te rollen' },
    { id: 'buit',      zoek: 'loot vondst schat', bron: true, label: 'Buit',          icon: 'vault',       toets: 'U', hint: 'Een vondst om te onthullen' },
    { id: 'brief',     zoek: 'post', vrij: true, label: 'Brief',         icon: 'mail',        toets: 'R', hint: 'Een brief die je hier verstuurt' },
    { id: 'muziek',    zoek: 'spotify', vrij: true, label: 'Muziek',        icon: 'music',       toets: 'M', hint: 'Een nummer of afspeellijst' },
    { id: 'rust',      zoek: 'long short rest', bron: true, label: 'Rust',          icon: 'moon',        toets: 'E', hint: 'Lange of korte rust' },
    { id: 'levelup',   label: 'Level omhoog',  icon: 'sparkles',    toets: 'O', hint: 'Zet voor de hele party een level-up klaar' },
    { id: 'quest',     zoek: 'quest', bron: true, label: 'Missie',        icon: 'pin',         toets: 'I', hint: 'Een missie op het bord zetten of verderzetten' },
    { id: 'geluid',    zoek: 'audio', bron: true, label: 'Geluid',        icon: 'volume-2',    toets: 'Z', hint: 'Een geluid uit de bibliotheek, hier laten horen' },
    { id: 'omgeving',  zoek: 'effect lair', bron: true, label: 'Omgeving',      icon: 'mountain',    toets: 'F', hint: 'De grond beeft, het water stijgt — met Saving Throw' },
  ]},
];
export const SOORTEN = INVOEG_MENU.flatMap(g => g.items);
const _soort = (id) => SOORTEN.find(s => s.id === id);
// Zolang je nog niets koos staan deze bovenaan; daarna wat jij het vaakst gebruikt.
const VAAK = ['kop', 'kaartje', 'voorlezen', 'gevecht'];

// ── Kleuren ──
// Eén regel tekst als html. Alleen kleur en streepjes, nooit een ander lettertype of een andere
// dikte: deze laag ligt precies achter het tekstvak, en een letter die breder wordt schuift de rest op.
const STUK = /(!\[\[[^[\]\n]+\]\]|\[\[[^[\]\n]+\]\]|\bDC ?\d{1,2}\b|\{(?:rood|groen|blauw|goud|paars|oranje|grijs):|\*\*\*|\*\*|\*|__|~~|==)/;
function _inline(regel, ctx) {
  return regel.split(STUK).map((deel, i) => {
    if (i % 2 === 0) return esc(deel);
    if (deel.startsWith('![[')) return `<span class="at-beeld${ctx.bestand?.(deel.slice(3, -2)) === false ? ' at-mis' : ''}">${esc(deel)}</span>`;
    if (deel.startsWith('[[')) {
      const ruw = deel.slice(2, -2), mis = ctx.kent?.(ruw.split('|')[0].split('#')[0].trim()) === false;
      return `<span class="at-teken">[[</span><span class="at-naam${mis ? ' at-mis' : ''}">${esc(ruw)}</span><span class="at-teken">]]</span>`;
    }
    if (/^DC/.test(deel)) return `<span class="at-dc">${esc(deel)}</span>`;
    return `<span class="at-teken">${esc(deel)}</span>`;
  }).join('');
}

// Alle regels, elk als { cls, html, soort }. `soort` alleen op de eerste regel van een blok: daar
// hangt het tekentje in de kantlijn aan.
export function kleurRegels(tekst, ctx = {}) {
  let blok = null;
  return String(tekst ?? '').split('\n').map((r) => {
    const c = r.match(CALLOUT);
    if (c) {
      blok = c[1].toLowerCase();
      const kop = c[2], voor = r.slice(0, r.length - kop.length);
      const mis = ctx.klopt?.(blok, kop.trim()) === false;
      return { cls: `at-blok at-blok--${blok.replace(/[^a-z-]/g, '')} at-blok-kop`, soort: blok,
        html: `<span class="at-teken">${esc(voor)}</span>${kop ? `<span class="at-kopnaam${mis ? ' at-mis' : ''}">${esc(kop)}</span>` : ''}` };
    }
    if (blok && /^>/.test(r)) {
      const m = r.match(/^>\s?/)[0];
      return { cls: `at-blok at-blok--${blok.replace(/[^a-z-]/g, '')}`, html: `<span class="at-teken">${esc(m)}</span>${_inline(r.slice(m.length), ctx)}` };
    }
    blok = null;
    const k = r.match(KOP);
    if (k) return { cls: `at-kop at-kop--${k[1].length}`, html: `<span class="at-teken">${k[1]}</span>${_inline(r.slice(k[1].length), ctx)}` };
    if (/^\s*-{3,}\s*$/.test(r)) return { cls: 'at-breuk', html: esc(r) };
    if (/^\s*>/.test(r)) return { cls: 'at-citaat', html: _inline(r, ctx) };
    if (/^\s*\|.*\|\s*$/.test(r)) return { cls: 'at-tabel', html: _inline(r, ctx) };
    const l = r.match(/^\s*([-*]|\d+[.)])\s+/);
    if (l) return { cls: 'at-lijst', html: `<span class="at-teken">${esc(l[0])}</span>${_inline(r.slice(l[0].length), ctx)}` };
    return { cls: '', html: _inline(r, ctx) };
  });
}

// ── De rode draad ──
// Per sectie: wat zit erin, en wat is nog niet af. Alleen het eigen stuk, tot de volgende kop.
export function draad(tekst, ctx = {}) {
  const regels = String(tekst ?? '').split('\n');
  const uit = [];
  let nu = { niveau: 0, titel: '', regel: 0, tekens: [], open: [] };
  const klaar = () => { if (nu.niveau || nu.tekens.length || nu.open.length) uit.push(nu); };
  const open = (soort, wat, regel, blok) => {
    if (!nu.open.some(o => o.soort === soort && o.wat === wat && o.blok === blok)) nu.open.push({ soort, wat, regel, ...(blok ? { blok } : {}) });
  };
  const teken = (soort, regel, wat) => nu.tekens.push({ soort, regel, wat });
  regels.forEach((r, i) => {
    const k = r.match(KOP);
    if (k) { klaar(); nu = { niveau: k[1].length, titel: k[2].replace(/[[\]]/g, '').trim(), regel: i, tekens: [], open: [] }; }
    const c = r.match(CALLOUT);
    if (c) {
      const soort = c[1].toLowerCase(), kop = c[2].trim();
      teken(soort, i, kop);
      if (ctx.klopt?.(soort, kop) === false) open('blok', kop, i, soort);
    }
    for (const m of r.matchAll(EMBED)) {
      const [id, bij] = m[1].split('|');
      teken(ctx.geluid?.(id.trim()) ? 'geluid' : 'beeld', i, bij || '');
      if (ctx.bestand?.(m[1]) === false) open('bestand', m[1], i);
    }
    for (const m of r.matchAll(NAAM)) {
      const naam = m[2].split('|')[0].split('#')[0].trim();
      if (naam && ctx.kent?.(naam) === false) open('naam', naam, i);
    }
  });
  klaar();
  return uit;
}

// ── Zoeken in de tekst ──
export function zoekIn(tekst, q, max = 60) {
  const naald = plat(String(q ?? '').trim());
  if (naald.length < 2) return [];
  const t = String(tekst ?? ''), hooi = plat(t), uit = [];
  let sectie = '', regel = 0, begin = 0;
  for (const r of t.split('\n')) {
    const k = r.match(KOP);
    if (k) sectie = k[2].replace(/[[\]]/g, '').trim();
    for (let p = hooi.slice(begin, begin + r.length).indexOf(naald); p >= 0 && uit.length < max; p = hooi.slice(begin, begin + r.length).indexOf(naald, p + naald.length)) {
      const van = Math.max(0, p - 22), tot = Math.min(r.length, p + naald.length + 34);
      uit.push({ pos: begin + p, lengte: naald.length, regel, sectie,
        voor: (van ? '…' : '') + r.slice(van, p), raak: r.slice(p, p + naald.length), na: r.slice(p + naald.length, tot) + (tot < r.length ? '…' : '') });
    }
    begin += r.length + 1; regel++;
  }
  return uit;
}

// ── Invoegen door te typen ──
// Staat er vóór de cursor een `/` aan het begin van een woord? `en/of` en `1/2` tellen dus niet mee.
export function slashBij(tekst, cursor) {
  const regel = String(tekst ?? '').slice(0, cursor);
  const r = regel.slice(regel.lastIndexOf('\n') + 1);
  const m = r.match(/(?:^|\s)\/([^\s/][^/]{0,40})?$/);
  if (!m) return null;
  const q = m[1] || '';
  return { van: cursor - q.length - 1, q };
}

const _begint = (hooi, w) => plat(hooi).split(/[\s·-]+/).some(x => x.startsWith(w));
function _soortVan(woord) {
  const w = plat(woord);
  if (!w) return null;
  return SOORTEN.find(s => plat(s.label) === w || s.id === w)
    || SOORTEN.find(s => plat(s.label).startsWith(w)) || SOORTEN.find(s => _begint(`${s.label} ${s.zoek || ''}`, w)) || null;
}

// Wat er in de lijst komt. Rijen zijn óf een soort (`id`), óf iets uit de campagne (`soort` + `kop`).
export function slashRijen(q, { bronnen = {}, telling = {}, max = 40 } = {}) {
  const vraag = String(q ?? ''), spatie = vraag.search(/\s/);
  if (spatie > 0) {
    const s = _soortVan(vraag.slice(0, spatie)), rest = vraag.slice(spatie).trim();
    if (!s) return [];
    if (s.vrij) return [{ soort: s.id, kop: rest, naam: rest || s.label, bij: rest ? s.label : s.hint, icoon: s.icon }];
    if (!s.bron) return [{ id: s.id, naam: s.label, icoon: s.icon, toets: s.toets }];
    const woorden = plat(rest).split(/\s+/).filter(Boolean);
    const lijst = (bronnen[s.id] || []).filter(b => woorden.every(w => plat(b.naam).includes(w)));
    lijst.sort((a, b) => (plat(b.naam).startsWith(woorden[0] || '\0') ? 1 : 0) - (plat(a.naam).startsWith(woorden[0] || '\0') ? 1 : 0));
    const rijen = lijst.slice(0, max).map(b => ({ soort: s.id, kop: b.kop ?? b.naam, naam: b.naam, bij: b.bij || '', icoon: b.icoon || s.icon }));
    // Een naam die nog niet bestaat mag ook: dan maken we het kaartje er meteen bij.
    if (s.id === 'kaartje' && rest && !(bronnen.kaartje || []).some(b => plat(b.naam) === plat(rest))) rijen.push({ soort: 'kaartje', kop: rest, naam: rest, bij: 'nieuw kaartje', icoon: 'plus', nieuw: true });
    return rijen;
  }
  const w = plat(vraag);
  const rij = (s, groep) => ({ id: s.id, naam: s.label, icoon: s.icon, toets: s.toets, hint: s.hint, groep });
  if (!w) {
    const eigen = SOORTEN.filter(s => telling[s.id] > 0).sort((a, b) => telling[b.id] - telling[a.id]).map(s => s.id);
    const top = [...new Set([...eigen, ...VAAK])].slice(0, 4);
    return [...top.map(id => rij(_soort(id), 'Vaak gebruikt')),
      ...INVOEG_MENU.flatMap(g => g.items.filter(s => !top.includes(s.id)).map(s => rij(s, g.groep)))];
  }
  const eerst = SOORTEN.filter(s => plat(s.label).startsWith(w));
  const ook = SOORTEN.filter(s => !eerst.includes(s) && _begint(`${s.label} ${s.zoek || ''}`, w));
  const namen = w.length < 2 ? [] : SOORTEN.filter(s => s.bron && s.id !== 'rust').flatMap(s =>
    (bronnen[s.id] || []).filter(b => _begint(b.naam, w)).slice(0, 6).map(b => ({ soort: s.id, kop: b.kop ?? b.naam, naam: b.naam, bij: b.bij || s.label, icoon: b.icoon || s.icon })));
  return [...eerst, ...ook].map(s => rij(s, '')).concat(namen).slice(0, 12);
}

// Hoe een stuk in de tekst landt. Een kader staat los, met een witregel ervoor en erna; is die er
// al, dan komt er geen tweede bij. Achter `## ` en `- ` typ je zelf door, dus daar geen regel erna.
export function landing(tekst, van, tot, stuk, { blok = false, marker = false } = {}) {
  if (!blok && !marker) return { van, tot, tekst: stuk, cursor: van + stuk.length };
  let v = van;
  while (v > 0 && tekst[v - 1] === ' ') v--;
  const voor = tekst.slice(0, v), na = tekst.slice(tot);
  const boven = !voor || voor.endsWith('\n\n') ? '' : voor.endsWith('\n') ? '\n' : '\n\n';
  if (marker) return { van: v, tot, tekst: boven + stuk, cursor: v + boven.length + stuk.length };
  const onder = na.startsWith('\n\n') ? '' : na.startsWith('\n') ? '\n' : '\n\n';
  return { van: v, tot, tekst: boven + stuk + onder, cursor: v + boven.length + stuk.length + 2 };
}
