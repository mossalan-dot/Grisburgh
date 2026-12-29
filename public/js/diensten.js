// ── De diensten: elke dienst een plek met een eigen voorwerp ──
//
// Negen schermen waren negen keer hetzelfde zwarte vlak: portret, zin, knoppen.
// De plaat die de DM uitkoos lag erachter. Nu sta je in de ruimte: wie er staat
// praat tegen je in een tekstwolk, en wat je komt doen ligt op een voorwerp van
// díé plek. Een krijtbord, een dossier, een kristallen bol, een kasboek.
//
// Alles hier krijgt zijn gegevens binnen en geeft een string terug. Ophalen en
// afrekenen gebeurt in app.js.
import { SFEER, sfeerSleutel } from './kaartsfeer.js?v=6';

const W = () => globalThis.window || {};
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const escArg = (s) => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, ''));
const ic = (n, o) => W().icon?.(n, o) || '';
const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const hoofd = (s) => { const t = String(s || ''); return t.charAt(0).toUpperCase() + t.slice(1); };

// Waar een plaatje vandaan komt weet alleen de app.
let _klein = () => '', _breed = () => '';
export function koppel({ klein, breed }) { _klein = klein; _breed = breed; }

// ── Geld ────────────────────────────────────────────────────────────────────
export const inCl = (p) => (p == null ? 0 : typeof p === 'number' ? p : (Number(p.fl) || 0) * 100 + (Number(p.kn) || 0) * 10 + (Number(p.cl) || 0));
/** Een bedrag zoals het op een knop past: "2 gp 5 sp". Niets kost "gratis". */
export const geld = (p, leeg = 'gratis') => { const cl = Math.round(inCl(p)); return cl ? W()._muntKort?.({ fl: 0, kn: 0, cl }, ' ') ?? `${cl}` : leeg; };
/** "1,28", "12" of "3 kn" naar de kleinste munt. Wat geen bedrag is geeft null. */
export function leesBedrag(t) {
  const s = String(t ?? '').trim(); if (!s) return null;
  const m = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(s);
  if (m) return Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
  return W()._prijsNaarCl?.(s) ?? null;
}
const teDuur = (cl, beurs) => beurs != null && cl > inCl(beurs);

// ── Bouwstenen ──────────────────────────────────────────────────────────────
/** Een gezicht. Laadt de plaat niet, dan blijft het teken eronder staan. */
export const gezicht = (id, teken = 'user', klas = '') =>
  `<span class="dv-gezicht${klas ? ` ${klas}` : ''}">${ic(teken)}${id ? `<img src="${esc(_klein(id))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
export const knop = (wat, doe, { prijs = null, beurs = null, stil = false, uit = false, teken = '', klas = '', titel = '' } = {}) => {
  const duur = prijs != null && teDuur(inCl(prijs), beurs);
  return `<button type="button" class="dv-knop${stil ? ' dv-knop--stil' : ''}${duur ? ' is-teduur' : ''}${klas ? ` ${klas}` : ''}"${uit ? ' disabled' : ''}${titel ? ` title="${esc(titel)}"` : ''} onclick="${doe}">${teken ? ic(teken) : ''}<span>${esc(wat)}</span>${prijs != null ? `<b class="dv-prijs">${esc(geld(prijs))}</b>` : ''}</button>`;
};
const bolletjes = (vol, totaal, wat) => `<span class="dv-bol-rij" role="img" aria-label="${esc(wat)}">${Array.from({ length: totaal }, (_, i) => `<i${i < vol ? ' class="is-vol"' : ''}></i>`).join('')}</span>`;
export const tabs = (lijst, nu, doe) => (lijst.length < 2 ? '' : `<div class="dv-tabs" role="tablist">${lijst.map(([k, naam, teken]) =>
  `<button type="button" role="tab" class="dv-tab${k === nu ? ' is-nu' : ''}" data-tab="${k}" aria-selected="${k === nu}" onclick="${doe}('${k}')">${ic(teken)} ${esc(naam)}</button>`).join('')}</div>`);
const vlak = (stof, binnen, klas = '') => `<div class="dv-vlak dv-vlak--${stof}${klas ? ` ${klas}` : ''}">${binnen}</div>`;
const melding = (tekst, teken = 'hourglass') => `<p class="dv-melding">${ic(teken)}<span>${tekst}</span></p>`;
const kaartje = (type, id, naam) => `<button type="button" class="dv-kaartje" title="Bekijk het kaartje" aria-label="Bekijk het kaartje van ${esc(naam)}" onclick="event.stopPropagation();window._openDetail('${escArg(type)}','${escArg(id)}')">${ic('arrow-up-right')}</button>`;

/**
 * De romp van elk dienstscherm: de balk, wie er staat en wat hij zegt, en
 * daarnaast (op een telefoon eronder) wat er op tafel ligt. Met `vast` houdt zijn
 * tekstwolk op een telefoon altijd dezelfde maat, zodat een antwoord niets verschuift.
 */
export function romp({ sleutel, plaat = null, terug = null, naam = '', onder = '', portret = null, teken = 'user', weg = false, focus = '', portretKlik = '', zegt = '', zegtExtra = '', beurs = null, titel, geluid = true, extra = '', bij = '', breed = false, vast = false }, binnen) {
  const wie = naam || zegt;
  return `<div class="herberg-scene dv dv--${esc(sleutel)}"${plaat ? ` style="background-image:url('${esc(_breed(plaat))}')"` : ''}>
    <div class="herberg-content dv-ruimte${wie ? '' : ' dv-ruimte--los'}${breed ? ' dv-ruimte--breed' : ''}">
      <div class="dv-balk">
        ${terug ? `<button type="button" class="dv-terug" onclick="${terug.doe}">${ic('chevron-left')} ${esc(terug.naam)}</button>` : ''}
        <span class="dv-balk-rest">${W()._beursPil?.(beurs, titel) ?? ''}${extra}${geluid ? W()._geluidBtn?.() ?? '' : ''}${W()._helpBtn?.(sleutel) ?? ''}</span>
      </div>
      ${wie ? `<div class="dv-wie${vast ? ' dv-wie--vast' : ''}">
        <div class="herberg-portrait-wrap dv-portret${weg ? ' is-weg' : ''}">${portretKlik ? `<button type="button" onclick="${portretKlik}" title="Bekijk het kaartje">` : ''}<span class="dv-lijst">${ic(teken)}${portret ? `<img src="${esc(_klein(portret))}" alt="${esc(naam)}"${focus ? ` style="object-position:${esc(focus)}"` : ''} onerror="this.remove()">` : ''}</span>${portretKlik ? '</button>' : ''}</div>
        <div class="dv-praat">
          ${naam ? `<h2 class="dv-naam">${esc(naam)}</h2>` : ''}${onder ? `<p class="dv-onder">${esc(onder)}</p>` : ''}
          ${zegt ? `<div class="dv-wolk${vast && zegt.length < 62 ? ' is-kort' : ''}" aria-live="polite"><p>${esc(zegt)}</p>${zegtExtra}${vast ? '<button type="button" class="dv-meer" aria-expanded="false" onclick="window._dienstMeer(this)" hidden>Lees verder</button>' : ''}</div>` : ''}
        </div>
      </div>` : ''}
      <div class="dv-tafel">${binnen}</div>
      ${bij}
    </div>
  </div>`;
}

// ── Bladeren door een lange lijst ───────────────────────────────────────────
// Een rooster met `data-blader="rijen"` toont drie rijen (hoeveel er naast elkaar
// passen weet alleen het scherm), met een getal zoveel stuks. De rest staat op een
// volgend blad. Waar je was staat hier, want een klik tekent het scherm opnieuw.
const RIJEN = 3, _blad = new Map();
export const vanVoren = () => _blad.clear();
export const bladzijden = (n, per) => Math.max(1, Math.ceil(n / Math.max(1, per)));
const bladknoppen = (id) => `<div class="dv-blader" hidden><button type="button" aria-label="Vorige bladzijde" onclick="window._dienstBlad('${id}',-1)">${ic('chevron-left')}</button><span aria-live="polite"></span><button type="button" aria-label="Volgende bladzijde" onclick="window._dienstBlad('${id}',1)">${ic('chevron-right')}</button></div>`;
export function blader(id, stap = 0) {
  const bak = document.getElementById(id), rooster = bak?.querySelector('[data-blader]'); if (!rooster?.offsetWidth) return;
  const wat = rooster.dataset.blader, per = wat === 'rijen' ? RIJEN * getComputedStyle(rooster).gridTemplateColumns.split(' ').length : Number(wat);
  const alle = [...rooster.querySelectorAll('[data-naam]')], raak = alle.filter(e => !('weg' in e.dataset)), n = bladzijden(raak.length, per);
  const nu = Math.min(n - 1, Math.max(0, (_blad.get(id) || 0) + stap)); _blad.set(id, nu);
  const toon = (b) => alle.forEach(e => { const i = raak.indexOf(e); e.hidden = i < b * per || i >= (b + 1) * per; });
  // Het langste blad bepaalt de hoogte: de pijlen blijven onder je vinger liggen.
  const maat = `${per}:${raak.length}:${rooster.offsetWidth}`;
  if (rooster.dataset.maat !== maat) {
    let h = 0; rooster.style.minHeight = '';
    if (n > 1) for (let b = 0; b < n; b++) { toon(b); h = Math.max(h, rooster.offsetHeight); }
    rooster.style.minHeight = h ? `${h}px` : ''; rooster.dataset.maat = maat;
  }
  toon(nu);
  const balk = bak.querySelector('.dv-blader'), [terug, verder] = balk.querySelectorAll('button');
  balk.hidden = n < 2; balk.querySelector('span').textContent = `${nu + 1} van ${n}`; terug.disabled = nu === 0; verder.disabled = nu === n - 1;
}
/** Na het tekenen: wat pas te meten is als het er staat. */
export function schik(el) {
  el.querySelectorAll('[data-blader]').forEach(r => {
    const id = r.closest('[id]').id; let b = -1;
    blader(id);
    if (globalThis.ResizeObserver) new ResizeObserver(() => { if (r.offsetWidth !== b) { b = r.offsetWidth; blader(id); } }).observe(r);
    W()._veegNavigatie?.(r, { vorige: () => blader(id, -1), volgende: () => blader(id, 1), toetsen: false });
  });
  const w = el.querySelector('.dv-wie--vast .dv-wolk'), p = w?.querySelector('p');
  if (p && p.scrollHeight > p.clientHeight + 3) { w.classList.add('is-lang'); w.querySelector('.dv-meer').hidden = false; }
}
/** Een lange roddel klapt open óver de tafel heen: er schuift niets op. */
export function meer(knopje) {
  const open = knopje.closest('.dv-wolk').classList.toggle('is-heel');
  knopje.textContent = open ? 'Inklappen' : 'Lees verder'; knopje.setAttribute('aria-expanded', open);
}

/** Iemand uitkiezen: iedereen staat er met zijn gezicht, en typen maakt het korter. */
export function kiezer(id, lijst, doe, { uit = false, type = false } = {}) {
  return `<div class="dv-kiezer" id="${id}">
    ${lijst.length > 6 ? `<label class="dv-zoek">${ic('search')}<input type="search" autocomplete="off" aria-label="Zoek op naam" oninput="window._dienstZoek('${id}',this.value)"></label>` : ''}
    <div class="dv-gezichten" data-blader="rijen">${[...lijst].sort((a, b) => a.name.localeCompare(b.name, 'nl')).map(e => `<span class="dv-mens" data-naam="${esc((W()._normSearch || (x => String(x).toLowerCase()))(e.name))}">
      <button type="button"${uit ? ' disabled' : ''} onclick="${doe}('${escArg(e.id)}','${escArg(e.type)}','${escArg(e.name)}')">${gezicht(e.id, e.type === 'locaties' ? 'map-pin' : 'user')}<span class="dv-mens-naam">${esc(e.name)}</span></button>${type ? kaartje(e.type, e.id, e.name) : ''}</span>`).join('')}</div>${bladknoppen(id)}
    <p class="dv-stil" data-niets hidden>Niemand van die naam bekend.</p></div>`;
}
/** Filtert een kiezer (of de wezens van de magizoöloog) op wat je typt. */
export function zoek(id, q) {
  const bak = document.getElementById(id); if (!bak) return;
  const n = (W()._normSearch || (x => String(x).toLowerCase()))(q).trim(); let raak = 0;
  bak.querySelectorAll('[data-naam]').forEach(el => { const ja = el.dataset.naam.includes(n); el.hidden = !ja; if (ja) { raak++; delete el.dataset.weg; } else el.dataset.weg = ''; });
  _blad.delete(id); blader(id);
  const niets = bak.querySelector('[data-niets]'); if (niets) niets.hidden = raak > 0;
}

// ── De bon ──────────────────────────────────────────────────────────────────
// Eén plek waar je betaalt. Er staat wat het kost én wat je overhoudt, en kom je
// tekort, dan staat dat er vóór je klikt.
export function bonHtml({ wat, onder = '', cl = 0, beurs = null, doe = 'Betaal', rijen = [], veld = null, waarde = 0, kaal = false }) {
  const heb = beurs == null ? null : inCl(beurs), kort = heb != null && cl > heb ? cl - heb : 0;
  const rij = (a, b, k = '') => `<div class="dv-bon-rij${k ? ` ${k}` : ''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`;
  return `<div class="dv-bon" role="dialog" aria-modal="true" aria-labelledby="dv-bon-wat">
    <h3 id="dv-bon-wat">${esc(wat)}</h3>${onder ? `<p class="dv-bon-onder">${esc(onder)}</p>` : ''}
    ${kaal ? '' : `<dl>${rijen.map(([a, b]) => rij(a, b)).join('')}${veld ? '' : rij('Prijs', geld(cl), 'is-prijs')}${heb == null ? '' : rij('Je hebt', geld(heb, geld0()))}${heb == null || kort || veld ? '' : rij('Je houdt over', geld(heb - cl, geld0()))}</dl>`}
    ${veld ? `<label class="dv-veld">${esc(veld)}<input id="dv-bon-bedrag" inputmode="decimal" autocomplete="off"${waarde ? ` value="${(waarde / 100).toFixed(2).replace('.', ',')}"` : ''}></label><p class="dv-fout" id="dv-bon-fout" hidden></p>` : ''}
    ${kort ? W()._tekortHtml?.(kort) || `<p class="dv-fout">Je komt ${esc(geld(kort))} tekort.</p>` : ''}
    <div class="dv-bon-knoppen"><button type="button" class="dv-knop dv-knop--stil" data-bon="nee">${kort ? 'Terug' : 'Toch niet'}</button>${kort ? '' : `<button type="button" class="dv-knop" data-bon="ja"><span>${esc(doe)}</span></button>`}</div>
  </div>`;
}
const geld0 = () => `0 ${W()._muntAfk?.('cl') || ''}`.trim();

/** Laat de bon zien. Geeft `true`, of bij een bon met een veld het bedrag; `null` is toch niet. */
export function bon(wat) {
  document.querySelector('.dv-bon-achter')?.remove();
  const van = document.activeElement, el = document.createElement('div');
  el.className = 'dv-bon-achter'; el.innerHTML = bonHtml(wat); document.body.append(el);
  return new Promise((klaar) => {
    const uit = (v) => { document.removeEventListener('keydown', toets, true); el.remove(); van?.isConnected && van.focus?.(); klaar(v); };
    const ja = () => {
      if (!wat.veld) return uit(true);
      const cl = leesBedrag(el.querySelector('#dv-bon-bedrag').value), fout = el.querySelector('#dv-bon-fout');
      const zeg = !cl ? 'Vul hier een bedrag in.' : wat.beurs != null && cl > inCl(wat.beurs) ? 'Zoveel heb je niet.' : '';
      if (zeg) { fout.textContent = zeg; fout.hidden = false; return; }
      uit(cl);
    };
    const toets = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return uit(null); }
      if (e.key === 'Enter' && e.target.id === 'dv-bon-bedrag') { e.preventDefault(); return ja(); }
      if (e.key !== 'Tab') return;
      const k = [...el.querySelectorAll('button,input')], i = k.indexOf(document.activeElement), n = i + (e.shiftKey ? -1 : 1);
      if (i < 0 || n < 0 || n >= k.length) { e.preventDefault(); k[e.shiftKey ? k.length - 1 : 0]?.focus(); }
    };
    document.addEventListener('keydown', toets, true);
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-bon="nee"]') || e.target.closest('.dienst-tekort button')) uit(null);
      else if (e.target.closest('[data-bon="ja"]')) ja();
    });
    (el.querySelector('#dv-bon-bedrag') || el.querySelector('[data-bon="ja"]') || el.querySelector('[data-bon="nee"]')).focus();
  });
}

/** Een dienst waar je nu niet terechtkunt. */
export const gesloten = (zin, reden) => romp({ sleutel: 'dicht', geluid: false }, vlak('hout', `<span class="dv-slot">${ic('lock')}</span><h3>${esc(zin)}</h3><p class="dv-stil">${esc(reden)}</p>`));

// ── De herberg: wie aan de tafels zit, en het krijtbord ─────────────────────
export function herberg({ d, tab, keus, antwoord, groet, delen }) {
  const { config: c, state: s, currency, roddelStand: r } = d, waard = (c.waard || '').trim() || 'De waard';
  const menu = Array.isArray(c.menu) ? c.menu : [], over = Math.max(0, c.maxVragen - s.vragen);
  const weg = s.wachtOpRust || (s.cooldownTot && new Date(s.cooldownTot) > new Date()), op = weg || !over;
  const kan = [...(delen.roddels ? [['roddels', 'Roddels', 'message-circle']] : []), ...(delen.tap && menu.length ? [['tap', 'Aan de tap', 'beer']] : [])];
  const nu = kan.some(k => k[0] === tab) ? tab : kan[0]?.[0];
  const open = d.entities.filter(e => !e.uitgesproken);
  const roddels = () => vlak('hout', `
    <div class="dv-kop"><h3>Over wie wil je iets horen?</h3><span class="dv-stand">${bolletjes(op ? 0 : over, c.maxVragen, `Nog ${mv(op ? 0 : over, 'vraag', 'vragen')}`)} ${op ? 'geen vragen meer' : `nog ${mv(over, 'vraag', 'vragen')}`}</span></div>
    ${r?.totaal ? `<p class="dv-stil" title="Roddelregels op kaartjes die deze party kent. Een lange rust in de herberg put uit dezelfde pot.">${r.verteld} van ${r.totaal} onthuld</p>` : ''}
    ${op ? melding(`${esc(waard)} heeft genoeg verteld. Na een Long Rest heeft hij weer tijd voor je.`)
      : !open.length ? melding(`${esc(waard)} heeft niets nieuws te vertellen.`, 'message-circle')
      : `${kiezer('hb-kies', keus, 'window._herbergVraag', { type: true })}${open.length > keus.length ? knop('Andere namen', 'window._herbergShuffle()', { stil: true, teken: 'refresh-cw' }) : ''}`}`);
  const tap = () => vlak('krijt', `<h3 class="dv-krijt-kop">Vandaag</h3><ul class="dv-menu">${menu.map(m => {
    const cl = m.prijs ? leesBedrag(m.prijs) ?? W()._prijsNaarCl?.(m.prijs) : 0;
    const werk = [effect(m.heal, 'HP', 'heal'), effect(m.tempHp, 'Temporary HP', 'temp'), m.buffDesc ? `<span class="dv-merk dv-merk--buff">${esc(m.buffDesc)}</span>` : ''].join('');
    return `<li><div class="dv-menu-tekst"><strong>${esc(m.naam)}</strong>${m.beschrijving ? `<em>${esc(m.beschrijving)}</em>` : ''}${werk ? `<span class="dv-merken">${werk}</span>` : ''}</div>
      ${cl == null ? knop(`Bestel · ${m.prijs}`, `window._herbergBestel('${escArg(m.id)}')`) : knop('Bestel', `window._herbergBestel('${escArg(m.id)}')`, { prijs: cl, beurs: currency })}</li>`;
  }).join('')}</ul>`);
  const extra = antwoord?.over ? `<footer>over ${esc(antwoord.over.naam)}${antwoord.audioId ? `<button type="button" class="dv-kaartje" title="Luister" aria-label="Luister" onclick="window._audioToggle('${escArg(antwoord.audioId)}')">${ic('play')}</button>` : ''}${kaartje(antwoord.over.type, antwoord.over.id, antwoord.over.naam)}</footer>`
    : antwoord?.werk?.length ? `<footer class="dv-merken">${antwoord.werk.map(([soort, t]) => `<span class="dv-merk dv-merk--${soort}">${esc(t)}</span>`).join('')}</footer>` : '';
  return romp({
    sleutel: 'herberg', plaat: W()._dienstBackdropId?.(c), naam: c.naam || 'De herberg', onder: c.waard || '', portret: c.imageId, teken: 'beer', weg: !!weg && !antwoord, beurs: currency, vast: true,
    zegt: antwoord?.tekst || groet, zegtExtra: extra,
  }, `${tabs(kan, nu, 'window._herbergTab')}${nu === 'tap' ? tap() : nu === 'roddels' ? roddels() : vlak('hout', melding(`${esc(c.naam || 'De herberg')} verhuurt bedden, verder niets.`, 'bed'))}`);
}
function effect(w, achter, soort) {
  const t = String(w ?? '').trim(), n = /^\d+d\d+/i.test(t) ? t : (parseInt(t, 10) || 0) > 0 ? `+${parseInt(t, 10)}` : '';
  return n ? `<span class="dv-merk dv-merk--${soort}">${esc(n)} ${achter}</span>` : '';
}

// ── De tempel: een rij altaren ──────────────────────────────────────────────
const godKleur = (domein) => SFEER[sfeerSleutel(domein || '', 'god') || 'god']?.c || ['#e7c46a', '#8a6420'];
const godStijl = (g) => { const [a, b] = godKleur(g.domein); return `--god:${a};--god-diep:${b}`; };
function goddelijk({ eed, zegen, boete, beurs }) {
  const vloek = eed?.status === 'vloek', rij = [];
  if (eed) rij.push(`<div class="dv-band${vloek ? ' dv-band--vloek' : ''}">${ic(vloek ? 'skull' : 'scroll-text')}<span>${vloek ? 'Vervloekt door' : 'Je eed ligt bij'} <strong>${esc(eed.godNaam || '')}</strong></span>${eed.entityId ? kaartje(eed.entityType || 'voorwerpen', eed.entityId, eed.godNaam) : ''}${vloek ? knop('Doe boete', 'window._tempelBoete()', { prijs: boete, beurs }) : ''}</div>`);
  if (zegen) rij.push(`<div class="dv-band">${ic('sparkles')}<span>Gezegend door <strong>${esc(zegen.godNaam || '')}</strong></span>${zegen.usesMax ? bolletjes(zegen.uses || 0, zegen.usesMax, `${zegen.uses || 0} van ${zegen.usesMax}`) : ''}${zegen.entityId ? kaartje('voorwerpen', zegen.entityId, zegen.godNaam) : ''}</div>`);
  return rij.join('');
}
export function tempel({ d, portretten = {}, isDM }) {
  const { config: c, huidigeEed: eed, huidigeZegen: zegen, currency } = d, goden = c.goden || [];
  const boete = goden.find(g => g.naam === eed?.godNaam)?.boetePrijs || c.boetePrijs;
  return romp({ sleutel: 'tempel', plaat: W()._dienstBackdropId?.(c), beurs: currency, breed: true }, `
    <h2 class="dv-plek">${esc(c.naam || 'De Tempel')}</h2>${goddelijk({ eed, zegen, boete, beurs: currency })}
    ${!goden.length ? vlak('hout', isDM
      ? `<p>Er staan nog geen goden in deze tempel. Een god ontstaat uit <strong>Blessing-kaartjes</strong> in het archief: geef ze dezelfde <em>godNaam</em> en zet per kaartje of het een zegen, een eed of een vloek is. In Meesterkamer → Diensten → Tempel geef je ze een domein, een symbool en een portret.</p>`
      : melding('Er zijn nog geen goden bekend in deze tempel.', 'church'))
    : `<div class="dv-altaren">${goden.map(g => { const hier = eed && eed.godId === g.id, beeld = g.imageId || portretten[(g.naam || '').trim().toLowerCase()];
      return `<button type="button" class="dv-altaar${hier ? ' is-nu' : ''}" style="${godStijl(g)}" onclick="window._tempelBinnenTreden('${escArg(g.id)}')">
        <span class="dv-nis">${ic('church')}${beeld ? `<img src="${esc(_klein(beeld))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>
        <span class="dv-altaar-naam">${esc(g.naam)}</span>${g.domein ? `<span class="dv-altaar-domein">${esc(g.domein)}</span>` : ''}${hier ? `<span class="dv-altaar-eed">${ic('scroll-text')} jouw eed</span>` : ''}</button>`; }).join('')}</div>`}`);
}
export function altaar({ d, g, priester = '', groet, edenAan }) {
  const { config: c, huidigeEed: eed, huidigeZegen: zegen, currency } = d, zegens = (g.eenmaligeZegens || []).filter(Boolean);
  const boete = (c.goden || []).find(x => x.naam === eed?.godNaam)?.boetePrijs || c.boetePrijs, prijs = inCl(g.prijs) ? g.prijs : c.prijs;
  const id = g.priesterEntityId || null;
  return romp({
    sleutel: 'tempel', plaat: g.backdropId || g.locatieEntityId || W()._dienstBackdropId?.(c), terug: { naam: 'Tempel', doe: 'window._tempelTerugNaarLijst()' }, beurs: currency,
    naam: g.naam, onder: [g.domein, priester].filter(Boolean).join(' · '), portret: g.priestImageId || id || g.imageId, teken: 'church', zegt: groet,
    portretKlik: id ? `window._openDetail('personages','${escArg(id)}')` : '',
  }, `${goddelijk({ eed, zegen, boete, beurs: currency })}
    <div class="dv-offers" style="${godStijl(g)}">
      ${zegens.length ? `<section class="dv-offer"><span class="dv-offer-teken">${ic('sparkles')}</span><h3>Een zegening</h3><p>${zegens.length > 1 ? `Een d${zegens.length} bepaalt welke je krijgt.` : 'Je weet wat je krijgt.'}</p>${knop('Vraag een zegening', `window._tempelKies('${escArg(g.id)}','${escArg(g.naam)}')`, { prijs, beurs: currency })}</section>` : ''}
      ${edenAan ? `<section class="dv-offer dv-offer--eed"><span class="dv-offer-teken">${ic('scroll-text')}</span><h3>Een eed</h3>${eed ? `<p>${eed.godId === g.id ? 'Je hebt hem hier al afgelegd.' : 'Je bent al aan een ander gebonden.'}</p>` : `<p>Voor altijd, of tot je hem breekt.</p>${knop('Leg een eed af', 'window._tempelEedCinema()', { prijs: g.eedPrijs || c.eedPrijs, beurs: currency })}`}</section>` : ''}
      ${!zegens.length && !edenAan ? melding('Dit altaar heeft nu niets te bieden.', 'church') : ''}
    </div>`);
}

// ── De detective: een bureau vol dossiers ───────────────────────────────────
export function gock({ d, tab, groet, gerucht, geruchtenAan, over = null, tekst = '' }) {
  const { config: c, geval, beschikbaar: b = [], currency } = d, naam = c.naam;
  const zaak = (stempel, binnen) => vlak('dossier', `<span class="dv-klem">${gezicht(geval.entityId, 'user')}</span><p class="dv-dossier-kop">Betreft</p><h3>${esc(geval.entityName)}</h3><span class="dv-stempel">${stempel}</span>${binnen}`);
  let rest = ''; if (geval?.klaarOp) { const ms = new Date(geval.klaarOp) - Date.now(); if (ms > 0) { const u = Math.floor(ms / 36e5), m = Math.ceil(ms % 36e5 / 6e4); rest = u ? `${u} uur en ${m} min` : `${m} min`; } }
  const onderzoek = () => (geval?.gereed && !geval.opgehaald)
    ? zaak('Gesloten', `<p class="dv-getypt">${esc(geval.tekst)}</p><div class="dv-knoppen">${geval.isGeheim && geval.entityId ? knop('Bekijk kaartje', `window._openDetail('${escArg(geval.entityType)}','${escArg(geval.entityId)}')`, { stil: true, teken: 'arrow-up-right' }) : ''}${knop('Neem het dossier mee', 'window._gockOpgehaald()')}</div>`)
    : geval && !geval.gereed ? zaak('Loopt', `<p class="dv-getypt">${esc(naam)} is ermee bezig. ${rest ? `Nog ongeveer ${rest}.` : 'Het rapport ligt er na de volgende Long Rest.'}</p>`)
    : vlak('papier', `<div class="dv-kop"><h3>Wie zoekt hij voor je uit?</h3><span class="dv-stand">${esc(geld(c.prijs))} · rapport na een Long Rest</span></div>${b.length ? kiezer('gock-kies', b, 'window._gockKies') : melding('Er zijn nog geen personen bekend.', 'users')}`);
  const praatje = () => vlak('papier', gerucht ? melding(`Je praatje over <strong>${esc(gerucht.entityNaam)}</strong> gaat binnenkort rond.`, 'venetian-mask')
    : !b.length ? melding('Er zijn nog geen mensen over wie je iets kunt laten rondgaan.', 'users')
    : !over ? `<div class="dv-kop"><h3>Over wie gaat het praatje?</h3><span class="dv-stand">${esc(geld(c.geruchtPrijs || c.prijs))}</span></div>${kiezer('gock-ger', b, 'window._gockGerKies')}`
    : `<div class="dv-gekozen">${gezicht(over.id)}<h3>${esc(over.naam)}</h3>${knop('Iemand anders', 'window._gockGerKies()', { stil: true })}</div>
       <label class="dv-veld">Wat moet er rondgaan?<textarea id="gock-ger-tekst" rows="4" oninput="window._gockGerTekst(this.value)">${esc(tekst)}</textarea></label>
       <div class="dv-knoppen">${knop('Laat het rondgaan', 'window._gockGerucht()', { prijs: c.geruchtPrijs || c.prijs, beurs: currency, teken: 'venetian-mask' })}</div>`);
  const kan = [['onderzoek', 'Onderzoek', 'search'], ...(geruchtenAan ? [['geruchten', 'Geruchten', 'venetian-mask']] : [])], nu = geruchtenAan ? tab : 'onderzoek';
  return romp({ sleutel: 'gock', plaat: W()._dienstBackdropId?.(c), naam, portret: c.imageId, teken: 'search', zegt: groet, beurs: currency },
    `${tabs(kan, nu, 'window._gockTab')}${nu === 'geruchten' ? praatje() : onderzoek()}`);
}

// ── De waarzegger: een bol en vijf kaarten ──────────────────────────────────
export const ZINTUIG = { Zien: 'eye', Horen: 'bell-ring', Ruiken: 'wind', Proeven: 'potion', Voelen: 'hand' };
export function ursula({ d, groet, draait = false }) {
  const { config: c, currency, onthuld: o, roll } = d, weg = d.geenSessie;
  // Wat ze zag ligt open en vooraan; de rest blijft dicht liggen, zonder tekst.
  const kaarten = !o ? '' : `<div class="dv-tarot">${Object.entries(ZINTUIG).map(([z, t]) => [z, t, (o.zintuigen || []).find(x => x.label === z)]).sort((x, y) => !!y[2] - !!x[2]).map(([z, t, k], i) =>
    `<div class="dv-kaart${k ? ' is-open' : ''}${draait ? ' draait' : ''}" style="--i:${i}"${k ? '' : ' title="Dit blijft in de mist"'}><span class="dv-kaart-rug" aria-hidden="true">${ic(t)}</span><div class="dv-kaart-voor">${ic(t)}<strong>${z}</strong>${k ? `<p>${esc(k.tekst)}</p>` : ''}</div></div>`).join('')}</div>`;
  const bol = (klein) => `<div class="dv-glas${klein ? ' dv-glas--klein' : ''}" aria-hidden="true"><i></i><i></i>${klein ? `<b>${roll ?? ''}</b>` : ''}</div>`;
  const stil = weg ? 'Er is nu niemand die de toekomst leest. Kom terug als er een sessie loopt.' : d.geenAkte ? 'Voorbij dit punt is de toekomst nog ongeschreven.' : !d.beschikbaar ? 'De nevelen tonen nu niets.' : '';
  return romp({ sleutel: 'ursula', plaat: W()._dienstBackdropId?.(c), naam: c.naam, portret: c.imageId, teken: 'sparkles', weg, beurs: currency, breed: !!o,
    zegt: weg ? `Even een fles jenever halen. ${c.naam}` : d.geenAkte ? 'Verder zie ik niets, kind. Nog niet.' : groet },
  stil ? vlak('fluweel', `${bol()}${melding(stil, 'moon')}`)
    : o ? vlak('fluweel', `<div class="dv-kop dv-kop--bol">${bol(true)}<h3>${roll === 6 ? 'Een volledig visioen' : `Ze wierp een ${roll}`}</h3>${d.doorNaam ? `<span class="dv-stand">gevraagd door ${esc(d.doorNaam)}</span>` : ''}</div>${kaarten}${o.concreet ? `<blockquote class="dv-concreet">${esc(o.concreet)}</blockquote>` : ''}`)
    : vlak('fluweel', `${bol()}<h3>Een blik op wat komen gaat</h3><p>Eén worp per akte, voor de hele groep.</p><div class="dv-knoppen">${knop('Vraag de voorspelling', 'window._ursulaVoorspel()', { prijs: c.prijs, beurs: currency, teken: 'dices' })}</div>`));
}

// ── De magizoöloog: veldnotities en hokken ──────────────────────────────────
const TREDE = ['naam', 'deels', 'volledig'], TREDE_NAAM = { naam: 'Naam', deels: 'Deels', volledig: 'Volledig' };
export function magizoo({ d, tab, groet, notitie, adoptieAan }) {
  const { config: c, monsters: m = [], adoptabel: a = [], metgezel, currency } = d, weg = d.wachtOpRust || (d.cooldownTot && new Date(d.cooldownTot) > new Date());
  const min = !d.wachtOpRust && weg ? Math.ceil((new Date(d.cooldownTot) - Date.now()) / 6e4) : 0, norm = W()._normSearch || (x => String(x).toLowerCase());
  const lijst = [...m].sort((x, y) => (x.niveau === 'volledig') - (y.niveau === 'volledig') || x.name.localeCompare(y.name, 'nl'));
  const onderzoek = () => vlak('papier', `
    ${notitie ? `<div class="dv-notitie"><p class="dv-dossier-kop">Veldnotitie</p><h3>${esc(notitie.naam)}</h3><p>Nu bekend: <strong>${TREDE_NAAM[notitie.niveau] || esc(notitie.niveau)}</strong></p>${notitie.roddel ? `<p class="dv-getypt">${esc(notitie.roddel)}</p>` : ''}${knop('Naar het bestiarium', "window.app.switchSection('bestiarium')", { stil: true, teken: 'arrow-up-right' })}</div>` : ''}
    <div class="dv-kop"><h3>Welk wezen onderzoekt hij?</h3></div>${weg ? melding(min ? `Hij werkt zijn aantekeningen nog bij, nog ongeveer ${min} min.` : 'Hij buigt zich nog over je vorige exemplaar. Kom terug na een Long Rest.', 'paw-print') : ''}
    ${!m.length ? melding('Jullie kennen nog geen wezens om te laten onderzoeken.', 'paw-print') : `<div id="mz-kies">${m.length > 6 ? `<label class="dv-zoek">${ic('search')}<input type="search" autocomplete="off" aria-label="Zoek een wezen" oninput="window._dienstZoek('mz-kies',this.value)"></label>` : ''}
    <ul class="dv-wezens" data-blader="5">${lijst.map(x => { const i = TREDE.indexOf(x.niveau) + 1; return `<li data-naam="${esc(norm(x.name))}"${x.niveau === 'volledig' ? ' class="is-af"' : ''}>${gezicht(x.imageId, 'paw-print', 'dv-gezicht--plaat')}
      <div class="dv-wezen-tekst"><strong>${esc(x.name)}</strong>${x.type ? `<em>${esc([x.size, x.type].filter(Boolean).join(' '))}</em>` : ''}<span class="dv-trede">${bolletjes(i, 3, `Trede ${i} van 3`)} ${TREDE_NAAM[x.niveau] || ''}${x.bron === 'magizoo' ? `<i title="Onderzocht door ${esc(c.naam)}">${ic('paw-print')}</i>` : ''}</span></div>
      ${x.niveau === 'volledig' ? '' : `<div class="dv-wezen-doe">${knop(x.niveau === 'naam' ? 'Gedeeltelijk' : 'Volledig', `window._magizooOnderzoek('${escArg(x.id)}','stap')`, { prijs: c.prijs, beurs: currency, uit: weg, stil: x.niveau === 'naam' })}${x.niveau === 'naam' ? knop('Volledig', `window._magizooOnderzoek('${escArg(x.id)}','volledig')`, { prijs: c.prijsVolledig, beurs: currency, uit: weg }) : ''}</div>`}</li>`; }).join('')}</ul>${bladknoppen('mz-kies')}<p class="dv-stil" data-niets hidden>Geen wezen van die naam bekend.</p></div>`}`);
  const adoptie = () => (metgezel ? `<div class="dv-hokken"><article class="dv-hok dv-hok--open"><span class="dv-hok-beeld">${ic('paw-print')}${metgezel.id ? `<img src="${esc(_klein(metgezel.id))}" alt="" onerror="this.remove()">` : ''}</span>
      <div class="dv-hok-tekst"><h3>${esc(metgezel.name)}</h3>${metgezel.soort && metgezel.soort !== metgezel.name ? `<p class="dv-onder">${esc(metgezel.soort)}</p>` : ''}<p>Loopt met jullie mee${metgezel.baasje ? `, en luistert naar <strong>${esc(metgezel.baasje)}</strong>` : ''}. Eén huisdier per party is genoeg.</p>${metgezel.id ? knop('Bekijk kaartje', `window._openDetail('personages','${escArg(metgezel.id)}')`, { stil: true, teken: 'arrow-up-right' }) : ''}</div></article></div>`
    : !a.length ? vlak('papier', melding('Er zoekt vandaag geen dier een baasje.', 'paw-print'))
    : `<div class="dv-hokken">${a.map(p => `<article class="dv-hok"><span class="dv-hok-beeld">${ic('paw-print')}${p.imageId ? `<img src="${esc(_klein(p.imageId))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>
      <div class="dv-hok-tekst"><h3>${esc(p.name)}</h3>${p.soortLabel ? `<p class="dv-onder">${esc(p.soortLabel)}</p>` : ''}${p.samenvatting ? `<p>${esc(p.samenvatting)}</p>` : ''}
      <label class="dv-veld">Hoe noem je hem?<input id="magizoo-naam-${esc(p.id)}" maxlength="40" value="${esc(p.naamSuggestie || '')}"></label>${knop('Adopteer', `window._magizooAdopteer('${escArg(p.id)}')`, { prijs: p.prijs, beurs: currency, teken: 'paw-print' })}</div></article>`).join('')}</div>`);
  const kan = [['onderzoek', 'Onderzoek', 'search'], ...(adoptieAan ? [['adoptie', 'Adoptie', 'paw-print']] : [])], nu = adoptieAan ? tab : 'onderzoek';
  return romp({ sleutel: 'magizoo', plaat: W()._dienstBackdropId?.(c), naam: c.naam, portret: c.imageId, teken: 'paw-print', zegt: groet, beurs: currency }, `${tabs(kan, nu, 'window._magizooTab')}${nu === 'adoptie' ? adoptie() : onderzoek()}`);
}

// ── Het gokhuis: briefjes en affiches ───────────────────────────────────────
/** Wat je terugkrijgt als je wint: je inzet plus de uitbetaling. */
export const winst = (cl, payout) => Math.round(cl * (Number(payout) + 1));
export function gokkers(ev, eerste = [], laatste = []) {
  if (!ev.opties?.length || (!eerste.length && !laatste.length)) return [];
  const zaad = [...ev.id].reduce((a, c) => a + c.charCodeAt(0), 0), g = (s) => { const x = Math.sin(zaad + s + 1) * 1e4; return x - Math.floor(x); }, uit = (l, s) => (l.length ? l[Math.floor(g(s) * l.length)] : '');
  return Array.from({ length: 3 + Math.floor(g(0) * 3) }, (_, i) => ({ naam: [uit(eerste, i * 7), uit(laatste, i * 13)].filter(Boolean).join(' '), op: uit(ev.opties, i * 3).naam, cl: (1 + Math.floor(g(i * 17) * 200)) * 100 }));
}
function wedje(ev, d) {
  const mijn = ev.mijnInzet, af = ev.status === 'afgerond', won = ev.opties.find(o => o.id === ev.uitkomst);
  const wanneer = ev.uitkomstModus === 'auto' && ev.sluitRust != null ? 'uitslag na een Long Rest' : ev.sluitTijd ? `nog ${(m => (m < 60 ? `${m} min` : `${Math.ceil(m / 60)} uur`))(Math.max(0, Math.ceil((new Date(ev.sluitTijd) - Date.now()) / 6e4)))}` : '';
  const kop = `<header><span class="dv-soort">${esc(ev.soort || 'Weddenschap')}</span><h3>${esc(ev.naam)}</h3>${!af && wanneer ? `<span class="dv-stand">${ic('moon')} ${wanneer}</span>` : ''}</header>`;
  if (af) { const ja = mijn && mijn.optieId === ev.uitkomst; return `<article class="dv-briefje is-af${ja ? ' is-winst' : ''}">${kop}<p class="dv-uitslag">Gewonnen door <strong>${esc(won?.naam || '—')}</strong></p>${mijn ? `<span class="dv-stempel${ja ? ' dv-stempel--goed' : ''}">${ja ? `+ ${esc(geld(mijn.bedragCl * won.payout))}` : 'Verloren'}</span>` : ''}</article>`; }
  const rij = (o) => `<span class="dv-optie-naam">${esc(o.naam)}</span><span class="dv-kans" title="${o.kans}% kans"><i style="width:${Math.max(4, Math.min(100, o.kans))}%"></i></span><span class="dv-kans-getal">${o.kans}%</span><span class="dv-keer">×${o.payout + 1}</span>`;
  const mensen = gokkers(ev, d.nameFirst, d.nameLast);
  return `<article class="dv-briefje${mijn ? ' is-gezet' : ''}">${kop}
    ${mijn ? `<div class="dv-opties">${ev.opties.map(o => `<div class="dv-optie${o.id === mijn.optieId ? ' is-nu' : ''}">${rij(o)}</div>`).join('')}</div><p class="dv-inzet">Jouw inzet: <strong>${esc(geld(mijn.bedragCl))}</strong>. Bij winst krijg je <strong>${esc(geld(winst(mijn.bedragCl, ev.opties.find(o => o.id === mijn.optieId)?.payout ?? 0)))}</strong>.</p>`
    : `<form data-wed="${esc(ev.id)}" onsubmit="event.preventDefault();window._tsWedden(this)" oninput="window._tsReken(this)"><div class="dv-opties" role="radiogroup" aria-label="${esc(ev.naam)}">${ev.opties.map(o => `<label class="dv-optie"><input type="radio" name="optie" value="${esc(o.id)}" data-keer="${o.payout}">${rij(o)}</label>`).join('')}</div>
      <div class="dv-inzet-rij"><label class="dv-veld">Inzet in ${esc(W()._muntAfk?.('fl') || 'fl')}<input name="bedrag" inputmode="decimal" autocomplete="off"></label><button type="submit" class="dv-knop"><span>Zet in</span></button></div><p class="dv-inzet" data-som aria-live="polite">Kies op wie je wedt.</p></form>`}
    ${mensen.length ? `<details class="dv-gokkers"><summary>Laatste gokkers</summary><ul>${mensen.map(m => `<li><span>${esc(m.naam)}</span><em>${esc(m.op)}</em><b>${esc(geld(m.cl))}</b></li>`).join('')}</ul></details>` : ''}</article>`;
}
export function schuldKort(l, naam, kanHeen) {
  return `<div class="dv-band dv-band--schuld">${ic('scroll-text')}<span>Je bent ${esc(naam)} <strong>${esc(geld(l.huidigVerschuldigdCl))}</strong> schuldig</span><span class="dv-knoppen">${kanHeen ? knop(`Naar ${naam}`, 'window._naarWoekeraar()', { stil: true }) : ''}${knop('Los af', 'window._tsAflossenDeel()')}</span></div>`;
}
export function tweespalt({ d, tab, groet, arenaAan, geldschieter, kanHeen }) {
  const { events = [], currency, lening, config: c = {}, arena = [], arenaSignups: sg = [], arenaVerslagen: vs = [] } = d, open = events.filter(e => e.status === 'open'), af = events.filter(e => e.status === 'afgerond');
  const wedden = () => `${open.length ? open.map(e => wedje(e, d)).join('') : vlak('hout', melding('Er zijn nu geen weddenschappen open.', 'dices'))}${af.length ? `<h3 class="dv-tussen">Geweest</h3>${af.map(e => wedje(e, d)).join('')}` : ''}`;
  const perk = () => `${sg.map(s => `<div class="dv-band">${ic('swords')}<span>Je staat ingeschreven voor <strong>${esc(s.boutNaam)}</strong>${s.tegenstander ? ` tegen ${esc(s.tegenstander)}` : ''}. De kamprechter roept je zo.</span></div>`).join('')}
    ${!arena.length ? vlak('hout', melding('Er staan nu geen partijen op het programma.', 'swords')) : `<div class="dv-affiches">${arena.map(b => { const in_ = sg.some(s => s.boutId === b.id), weg = vs.includes(b.id), cl = b.inzet ? leesBedrag(b.inzet) : 0;
      return `<article class="dv-affiche${weg ? ' is-verslagen' : ''}${b.verborgen && !weg ? ' is-koning' : ''}"><h3>${esc(b.naam || 'Arenapartij')}</h3>${b.tegenstander ? `<p class="dv-tegen"><span>tegen</span>${esc(b.tegenstander)}</p>` : ''}${b.beschrijving ? `<p>${esc(b.beschrijving)}</p>` : ''}
        ${b.prijs ? `<p class="dv-prijzengeld"><span>Te winnen</span><strong>${esc(prijsTekst(b.prijs))}</strong></p>` : ''}${weg ? '<span class="dv-stempel">Verslagen</span>' : in_ ? '<span class="dv-stempel dv-stempel--goed">Ingeschreven</span>' : cl == null ? knop(`Schrijf je in · ${b.inzet}`, `window._arenaAanmeld('${escArg(b.id)}')`) : knop('Schrijf je in', `window._arenaAanmeld('${escArg(b.id)}')`, { prijs: cl, beurs: currency, teken: 'crossed-swords' })}</article>`; }).join('')}</div>`}`;
  const heeft = arenaAan && (arena.length || sg.length), nu = heeft ? tab : 'wedden';
  return romp({ sleutel: 'tweespalt', plaat: W()._dienstBackdropId?.(c), naam: c.naam || 'Het gokhuis', portret: c.imageId, teken: 'dices', zegt: groet, beurs: currency },
    `${lening ? schuldKort(lening, geldschieter, kanHeen) : ''}${tabs([['wedden', 'Weddenschappen', 'coins'], ...(heeft ? [['arena', 'Strijdperk', 'crossed-swords']] : [])], nu, 'window._tsTab')}${nu === 'arena' ? perk() : wedden()}`);
}
/** Een prijs die de DM intikte ("8 fl"), in de munten van deze campagne. */
export const prijsTekst = (t) => { const cl = leesBedrag(t); return cl == null ? String(t ?? '') : geld(cl); };

// ── De geldschieter: een kasboek dat vooruit rekent ─────────────────────────
/** Wat een lening na een aantal nachten kost. Zelfde som als `_tsSchuld` op de server. */
export const naNachten = (cl, n, rente, max) => Math.ceil(cl * Math.min((1 + rente / 100) ** n, max));
export function prognose(cl, { rentePerRust: r = 30, maxFactor: m = 5 }) {
  return [1, 3, 7].map(n => { const na = naNachten(cl, n, r, m); return `<tr><th scope="row">na ${mv(n, 'nacht', 'nachten')}</th><td>${cl ? esc(geld(na)) : '—'}</td><td class="dv-staaf"><i style="width:${cl ? Math.min(100, na / (cl * m) * 100) : 0}%"></i></td></tr>`; }).join('');
}
export function woekeraar({ d, groet }) {
  const c = d.config || {}, s = (d.schulden || [])[0], v = d.verzoek, rust = d.ontspannen, beurs = d.currency, naam = hoofd(c.naam || 'De geldschieter');
  const st = s?.stand || {}, nu = st.huidigVerschuldigdCl ?? s?.hoofdsomCl ?? 0, plafond = (s?.hoofdsomCl || 0) * (c.maxFactor || 5);
  const boek = s ? `<h3>Wat je hem schuldig bent</h3>
      <p class="dv-schuld${nu > s.hoofdsomCl ? ' is-op' : ''}">${esc(geld(nu))}</p>
      <div class="dv-schuldbalk" role="img" aria-label="${Math.round(plafond ? nu / plafond * 100 : 0)}% van het hoogste dat hij rekent"><i style="width:${plafond ? Math.min(100, nu / plafond * 100) : 0}%"></i></div>
      <dl class="dv-regels"><div><dt>Begonnen met</dt><dd>${esc(geld(s.hoofdsomCl))}</dd></div><div><dt>Nachten</dt><dd>${st.rusten ?? 0}</dd></div>${rust ? '' : `<div><dt>Rente per nacht</dt><dd>${st.rentePerRust ?? c.rentePerRust ?? 30}%</dd></div>`}${s.waarvoor ? `<div><dt>Waarvoor</dt><dd>${esc(s.waarvoor)}</dd></div>` : ''}</dl>
      ${rust ? melding(`Iemand van <strong>${esc(rust.naam)}</strong> heeft een woordje gedaan. De rente staat stil.`, 'shield') : ''}${st.afgetopt ? melding('Hij is gestopt met tellen. Dat is geen goed teken.', 'skull') : ''}
      <div class="dv-knoppen">${knop('Een deel aflossen', 'window._tsAflossenDeel()', { stil: true })}${knop('Alles aflossen', 'window._tsAflossen()', { prijs: nu, beurs })}</div>`
    : v ? melding(`Je vroeg <strong>${esc(geld(v.bedragCl))}</strong>${v.waarvoor ? ` voor ${esc(v.waarvoor)}` : ''}. Hij denkt erover na.`)
    : `<h3>Hoeveel heb je nodig?</h3><form onsubmit="event.preventDefault();window._wkVraag()"><div class="dv-inzet-rij"><label class="dv-veld">Bedrag in ${esc(W()._muntAfk?.('fl') || 'fl')}<input id="wk-bedrag" inputmode="decimal" autocomplete="off" oninput="window._wkReken(this.value)"></label><button type="submit" class="dv-knop"><span>Vraag een lening</span></button></div></form>
      <p class="dv-stil" id="wk-grens">Hij leent tot ${esc(geld(c.maxLeenCl || 0))}.</p>
      <table class="dv-prognose"><caption>Wat je dan terugbetaalt</caption><tbody id="wk-prognose">${prognose(0, c)}</tbody></table>`;
  return romp({ sleutel: 'woekeraar', plaat: W()._dienstBackdropId?.(c), naam, portret: c.imageId || c.entityId, teken: 'coins', zegt: groet, beurs }, vlak('kasboek', boek));
}

// ── De facties: vaandels, en binnen een ladder ──────────────────────────────
const F_TEKEN = { tekst: 'sparkles', voorwerp: 'package', metgezel: 'user', verkoper: 'store', titel: 'crown' };
const gunst = (u) => { const n = u.type === 'titel' ? u.titel || 'Titel' : u.naam || u.tekst || ''; if (!n) return ''; const t = `${ic(F_TEKEN[u.type] || 'sparkles')} ${esc(n)}`;
  return u.entityId ? `<button type="button" class="dv-gunst" title="${esc(u.tekst || 'Bekijk kaartje')}" onclick="window._openDetail('${escArg(u.entityType || 'voorwerpen')}','${escArg(u.entityId)}')">${t}</button>` : `<span class="dv-gunst"${u.tekst ? ` title="${esc(u.tekst)}"` : ''}>${t}</span>`; };
const stand = (f) => { const l = f.ladder || [], v = l.find(r => !r.bereikt), max = !f.drempelVolgende; return { v, max, pct: max ? 100 : Math.min(100, Math.round((f.renown || 0) / f.drempelVolgende * 100)) }; };
/** Wat er nog bij moet, en wat je daarvoor krijgt. "4 van 10, dan Broeder" las als een raadsel. */
export const nogRenown = (f) => { const { v, max } = stand(f); return max ? 'Hoogste rang bereikt' : `Nog ${Math.max(0, f.drempelVolgende - (f.renown || 0))} renown tot ${v?.naam || 'de volgende rang'}`; };
export function facties({ lijst, label, beurs, plaat, embleem }) {
  if (!lijst.length) return romp({ sleutel: 'facties', plaat, beurs, geluid: false }, `<h2 class="dv-plek">${esc(label)}</h2>${vlak('hout', melding('Nog geen facties onthuld.', 'landmark'))}`);
  return romp({ sleutel: 'facties', plaat, beurs, breed: true }, `<h2 class="dv-plek">${esc(label)}</h2><div class="dv-vaandels">${lijst.map(f => { const { pct } = stand(f), i = f.rang?.index ?? 0;
    return `<div class="dv-vaandel dv-vaandel--${esc((f.stijl || '').replace(/[^a-z]/gi, '').toLowerCase() || 'gewoon')}"><button type="button" onclick="window._factieOpen('${escArg(f.id)}')"><span class="dv-embleem">${embleem(f)}</span><strong>${esc(f.naam)}</strong><span class="dv-rang">${esc(f.rang?.naam || 'Buitenstaander')}</span>${bolletjes(i + 1, (f.ladder || []).length || 1, `Trede ${i + 1} van ${(f.ladder || []).length || 1}`)}
      <span class="dv-renown"><i style="width:${pct}%"></i></span><small>${esc(nogRenown(f))}</small></button>${f.entityId ? kaartje('organisaties', f.entityId, f.naam) : ''}</div>`; }).join('')}</div>`);
}
export function factie({ f, missies = [], beurs, npcId, npcNaam, groet, embleem }) {
  const l = f.ladder || [], { v, max, pct } = stand(f), mijn = missies.filter(m => m.factieId === f.id), bezig = mijn.some(m => m.status === 'aangevraagd' || m.status === 'in-uitvoering'), h = f.hulp || {}, i = f.rang?.index ?? 0;
  const ladder = `<ol class="dv-ladder">${[...l].reverse().map(r => { const g = (r.unlocks || r.boons || []).map(gunst).filter(Boolean).join('');
    return `<li class="${r.bereikt ? 'is-bereikt' : ''}${r.index === i ? ' is-nu' : ''}"><span class="dv-sport">${r.bereikt ? ic('check') : ''}</span><div><strong>${esc(r.naam || '—')}</strong>${r.index === i ? '<em>jij staat hier</em>' : Number.isFinite(Number(r.drempel)) && r.drempel != null && !r.bereikt ? `<em>${Number(r.drempel)} renown</em>` : ''}${r.bereikt && g ? `<span class="dv-gunsten">${g}</span>` : ''}
      ${v && r.index === v.index && r.vereist?.regels?.length ? `<ul class="dv-eisen">${r.vereist.regels.map(x => `<li>${ic(x.ok ? 'check' : 'lock')} ${esc(x.wat)} <em>${esc(x.hebben)}</em></li>`).join('')}</ul>` : ''}</div></li>`; }).join('')}</ol>`;
  const missie = (m) => { const cl = inCl(m.valuta), st = m.status; return `<article class="dv-missie"><h4>${esc(m.title || m.titel || '')}</h4>${m.description || m.tekst ? `<p>${esc(m.description || m.tekst)}</p>` : ''}<footer>${m.renownBeloning ? `<span class="dv-merk">+${m.renownBeloning} renown</span>` : ''}${cl ? `<span class="dv-merk">${esc(geld(cl))}</span>` : ''}${st === 'aangevraagd' ? `<span class="dv-stand">${ic('hourglass')} wacht op de DM</span>` : st === 'in-uitvoering' ? `<span class="dv-stand">${ic('swords')} jullie zijn bezig</span>` : bezig ? `<span class="dv-stand">${ic('lock')} eerst de lopende missie</span>` : knop('Neem aan', `window._factieAccepteer('${escArg(m.id)}','${escArg(m.title || m.titel || '')}')`)}</footer></article>`; };
  const open = mijn.filter(m => ['in-uitvoering', 'aangevraagd', 'actief'].includes(m.status)).sort((a, b) => (a.status === 'actief') - (b.status === 'actief'));
  const groepen = [...(f.leden || []).reduce((m, x) => { const k = (x.chef || '').trim(); m.set(k, [...(m.get(k) || []), x]); return m; }, new Map())].sort((a, b) => !!a[0] - !!b[0]);
  return romp({ sleutel: 'facties', plaat: f.locatieEntityId, terug: { naam: 'Facties', doe: 'window._factieTerugNaarLijst()' }, beurs, naam: f.naam, onder: npcNaam, portret: npcId, teken: 'users', portretKlik: npcId ? `window._openDetail('personages','${escArg(npcId)}')` : '', zegt: groet }, `
    ${vlak('hout', `<div class="dv-kop"><span class="dv-embleem">${embleem(f)}</span><h3>${esc(f.rang?.naam || 'Buitenstaander')}</h3></div><span class="dv-renown"><i style="width:${pct}%"></i></span><p class="dv-stil">${esc(nogRenown(f))}</p>${l.length > 1 ? ladder : ''}`)}
    ${h.lopend ? `<div class="dv-band">${ic('user')}<span><strong>${esc(h.lopend.naam || 'Iemand')}</strong> loopt met jullie mee${h.lopend.duur === 'blijvend' ? '' : ' tot de volgende Long Rest'}</span>${knop('Bedanken', `window._factieHulpWeg('${escArg(f.id)}')`, { stil: true })}</div>` : h.beschikbaar ? `<div class="dv-band">${ic('user')}<span>Jullie mogen <strong>${esc(h.beschikbaar.naam || 'iemand van de factie')}</strong> om hulp vragen</span>${knop('Vraag hulp', `window._factieHulpRoep('${escArg(f.id)}')`)}</div>` : ''}
    ${open.length ? `<h3 class="dv-tussen">Missies</h3><div class="dv-missies">${open.map(missie).join('')}</div>` : ''}
    ${(f.verkopers || []).length ? `<h3 class="dv-tussen">Hier kun je terecht</h3>${f.verkopers.map(x => `<button type="button" class="dv-deur${x._dicht ? ' is-dicht' : ''}" onclick="window._openDetail('${escArg(x.winkelSoort || 'locaties')}','${escArg(x.winkelId)}',false,'voorraad')"${x._dicht ? ' title="Voor deze party nog dicht"' : ''}>${ic(x._dicht ? 'lock' : 'store')}<strong>${esc(x.winkelNaam)}</strong>${x.verkoperNaam ? `<em>${esc(x.verkoperNaam)}</em>` : ''}<b>${mv(x.aantal, 'ding', 'dingen')}</b></button>`).join('')}` : ''}
    ${groepen.length ? `<h3 class="dv-tussen">Leden</h3>${vlak('papier', groepen.map(([chef, wie]) => `${groepen.length > 1 ? `<p class="dv-dossier-kop">${chef ? `Onder ${esc(chef)}` : 'Leiding'}</p>` : ''}<div class="dv-gezichten">${wie.map(x => `<span class="dv-mens"><button type="button" onclick="window._openDetail('personages','${escArg(x.entityId)}')">${gezicht(x.entityId)}<span class="dv-mens-naam">${esc(x.naam)}</span>${x.rol ? `<small>${esc(x.rol)}</small>` : ''}</button></span>`).join('')}</div>`).join(''))}` : ''}`);
}

// ── De markt: kramen met een luifel ─────────────────────────────────────────
const LUIFEL = ['#8e2f25', '#2f5a57', '#6b4a8a', '#8a641c', '#3b5a2c', '#7a3558'];
export const luifel = (naam) => LUIFEL[[...String(naam)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % LUIFEL.length];
export function kramen(winkels, leeg) {
  if (!winkels.length) return vlak('hout', melding(esc(leeg), 'store'));
  return `<div class="dv-kramen">${winkels.map(w => { const dicht = w._verborgen ? 'Verborgen voor deze party' : w._onbereikbaar ? 'Niet bereikbaar in deze akte' : '', t = w.type ? W()._locIcoonNaam?.(w.type) || 'store' : 'store';
    return `<button type="button" class="dv-kraam${dicht ? ' is-dicht' : ''}" style="--luifel:${luifel(w.naam)}" onclick="window._marktOpen('${escArg(w.soort)}','${escArg(w.id)}')"><span class="dv-luifel" aria-hidden="true"></span><span class="dv-pui">${w.imageId ? `<img src="${esc(_klein(w.imageId))}" alt="" loading="lazy" onerror="this.remove()">` : ''}${gezicht(w.eigenaar?.imageId, t)}</span>
      <span class="dv-kraam-tekst"><strong>${esc(w.naam)}</strong>${w.eigenaar || w.type ? `<em>${esc(w.eigenaar?.naam || w.type)}</em>` : ''}<small>${w.rotatieOnbekend ? 'Wisselend aanbod' : mv(w.items.length, 'ding in de schappen', 'dingen in de schappen')}</small>${dicht ? `<small>${ic('lock')} ${dicht}</small>` : ''}</span></button>`; }).join('')}</div>`;
}

// ── De waren van een winkel ─────────────────────────────────────────────────
// Wat een speler ziet, in de winkel op de markt én op het winkeltabblad van het
// kaartje. De DM houdt zijn toonbank (de tabel) in render-campagne.js.
export function waren(items, winkelId, beurs, rarSleutel = () => '') {
  return `<ul class="dv-waren">${items.map((x, i) => { const cl = leesBedrag(x.prijs), n = x.stapelbaar;
    return `<li${x.uitverkocht ? ' class="is-op"' : ''}${x.rariteit ? ` data-rarity="${esc(rarSleutel(x.rariteit))}"` : ''}>${gezicht(x.imageId || x.entityId, 'package', 'dv-gezicht--plaat')}
      <div class="dv-waar-tekst">${x.entityId ? `<button type="button" title="Bekijk het kaartje" onclick="window._openDetailFromShop('${escArg(x.entityId)}')">${esc(x.naam || '—')}</button>` : `<strong>${esc(x.naam || '—')}</strong>`}<span class="dv-prijs${cl != null && teDuur(cl, beurs) ? ' is-teduur' : ''}">${esc(cl == null ? x.prijs || '—' : geld(cl))}</span></div>
      ${x.uitverkocht ? '<span class="dv-stempel">Uitverkocht</span>' : `<span class="dv-koop">${n ? `<input type="number" min="1" max="99" value="1" id="shop-qty-${i}" aria-label="Aantal ${esc(x.naam)}" oninput="this.value=Math.max(1,parseInt(this.value)||1)">` : ''}<button type="button" class="dv-knop" onclick="window._koopItem('${escArg(winkelId)}','${escArg(x.naam || '')}','${escArg(x.entityId || '')}',this,${n ? `parseInt(document.getElementById('shop-qty-${i}')?.value)||1` : 1},'${escArg(x.prijs || '')}')">Koop</button></span>`}</li>`; }).join('')}</ul>`;
}

/** Verkopen aan een winkel. Wat hij niet wil staat achter een uitklapje: dat lees je zelden. */
export function verkoop({ items = [], ratio }, winkelId) {
  const rij = (v, i) => { const n = v.stapelbaar && v.qty > 1; return `<li>${gezicht(v.entityId, 'package', 'dv-gezicht--plaat')}
      <div class="dv-waar-tekst"><button type="button" title="Bekijk het kaartje" onclick="window._openDetail('voorwerpen','${escArg(v.entityId)}')">${esc(v.naam)}${v.qty > 1 ? ` (${v.qty})` : ''}</button><span class="dv-prijs">${v.verkoopbaar ? esc(geld(v.aanbod)) : esc(v.reden || 'Niet verkoopbaar')}</span></div>
      ${v.aangeboden ? `<span class="dv-stand">${ic('hourglass')} aangeboden</span>` : v.verkoopbaar ? `<span class="dv-koop">${n ? `<input type="number" id="shop-vk-qty-${i}" aria-label="Aantal ${esc(v.naam)}" value="1" min="1" max="${v.qty}" oninput="this.value=Math.min(${v.qty},Math.max(1,parseInt(this.value)||1))">` : ''}<button type="button" class="dv-knop dv-knop--stil" onclick="window._verkoopItem('${escArg(winkelId)}','${escArg(v.entityId)}',this,${n ? `parseInt(document.getElementById('shop-vk-qty-${i}')?.value)||1` : 1})">Bied aan</button></span>` : ''}</li>`; };
  const wel = items.filter(v => v.verkoopbaar || v.aangeboden), niet = items.filter(v => !wel.includes(v));
  return `<section class="dv-vlak dv-vlak--schap dv-verkoop"><header class="dv-kop"><h3>Verkopen</h3><span class="dv-stand">hij biedt ${esc(ratio)}% van de winkelprijs</span></header>
    ${wel.length ? `<ul class="dv-waren">${wel.map(rij).join('')}</ul>` : '<p class="dv-stil">Je hebt niets bij je wat hij wil hebben.</p>'}
    ${niet.length ? `<details class="dv-gokkers"><summary>Dit koopt hij niet (${niet.length})</summary><ul>${niet.map(v => `<li><strong>${esc(v.naam)}</strong><em>${esc(v.reden || '')}</em></li>`).join('')}</ul></details>` : ''}
    <div id="shop-verkoop-feedback" class="shop-koop-feedback hidden"></div></section>`;
}

const uit = { bon, geld, inCl, leesBedrag, zoek, waren, verkoop };
if (globalThis.window) { window._diensten = uit; window._dienstZoek = zoek; window._dienstBlad = blader; window._dienstMeer = meer; }
