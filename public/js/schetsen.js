// ════════════════════════════════════════════════════════════════════════════
//  DE SCHETSEN: wat een class feature doet, even voor je uitgetekend
// ════════════════════════════════════════════════════════════════════════════
// De hand, het potlood en het poppetje komen uit `schets.js`. Hier staat alleen
// wát er getekend wordt. Een schets is een regel in `SCHETS`: van welke class of
// subclass, hoe lang, wat je hoort, en een functie die op tijd `t` het papier vult.
//
// De eerste 1,6 seconde is de opzet: dan verschijnt alles wat er al staat. Vanaf
// `A` gebeurt er iets. Speel je hem nog eens, dan begint hij bij `A`. Zorg dus dat
// alles uit de opzet klaar is vóór die tijd. Onder de inkt ligt waterverf (`waterverf.js`):
// waar het zich afspeelt en in welke kleuren hangt aan de subclass, niet aan de schets.
//
// De naam alleen is niet genoeg om een schets te kiezen: een zelfverzonnen class
// mag ook een "Evasion" hebben die iets heel anders doet. Vandaar `van`.
import { speelVel, velSvg } from './schets.js?v=10';
import { kastKlank } from './kast-klank.js?v=7';
import { papier } from './schetspapier.js?v=11';
import { VECHT } from './schetsen-vecht.js?v=11';
import { MAGIE } from './schetsen-magie.js?v=11';
import { SUB } from './schetsen-sub.js?v=8';
import { SPECIES } from './schetsen-species.js?v=5';
import { FEAT, KEUZE } from './schetsen-feats.js?v=4';
import { KLEED, SPELL, uitSpell } from './schetsen-spells.js?v=4';
import { TEKSTEN } from './schetsteksten.js?v=1';
import { tegenVan } from './schetsvijand.js?v=2';
import { camera } from './schetsleven.js?v=1';
import { decorVan, kleur } from './waterverf.js?v=4';

export const HERHAAL = 1.62;
export const SCHETS = { ...VECHT, ...MAGIE, ...SUB, ...SPECIES, ...KEUZE, ...FEAT, ...SPELL };

const plat = (s) => String(s || '').toLowerCase().replace(/['’`]/g, '').replace(/^channel divinity: /, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
const INDEX = {}; for (const k of Object.keys(SCHETS)) (INDEX[plat(k.split('#')[0])] ||= []).push(k);
// "Berserker" en "Path of the Berserker" zijn dezelfde: zo zoekt de tijdlijn subclasses ook.
const zelfde = (a, b) => a === b || (Math.min(a.length, b.length) > 4 && (a.includes(b) || b.includes(a)));
const past = (k, w) => SCHETS[k].van.some(v => v === '*' || zelfde(plat(v), plat(w)));
// Wie er precies zo heet gaat voor: "Rock Gnome" is iets anders dan "Gnome".
const juist = (k, w) => SCHETS[k].van.some(v => plat(v) === plat(w));
// Het moment waarop je je subclass kiest: elke class (en elke druk) noemt dat anders.
const PAD = /(^| )subclass( feature)?$|^(martial archetype|primal path|bard college|divine domain|druid circle|monastic tradition|sacred oath|ranger (archetype|conclave)|roguish archetype|sorcerous origin|otherworldly patron|arcane tradition|artificer specialist|blood hunter order)(:|$)/i;
/** De sleutel van de schets bij een feature, of '' als er geen is. `wie`: de class en de subclass waar hij vandaan komt. */
export const vind = (naam, ...wie) => { const n = PAD.test(naam) ? 'Subclass' : naam; return zoek(n, wie); };
const zoek = (naam, wie) => wie.map(w => w && ((INDEX[plat(naam)] || []).find(k => juist(k, w)) || (INDEX[plat(naam)] || []).find(k => past(k, w)))).find(Boolean) || (/ spells$/i.test(naam) && wie.filter(Boolean).length > 1 ? 'Subclass Spells' : '');
/** Een knop met een leeg vel, of niets. */
export function knopHtml(naam, ...wie) {
  const k = vind(naam, ...wie); return k ? knopVan(k, naam, wie) : '';
}
function knopVan(k, naam, wie) {
  const e = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), klasse = wie.find(w => w && past(k, w)) || '';
  return `<button type="button" class="mk-pop-knop sf-knop" data-schets="${e(k)}" data-wie="${e(klasse)}" data-van="${e(wie.filter(Boolean).join('|'))}" title="Speel het nog eens" aria-label="Laat nog eens zien wat ${e(naam)} doet"><canvas class="sc-verf" width="640" height="300"></canvas>${velSvg(`Een schets laat zien wat ${e(naam)} doet`, '', 7)}<i>${window.icon('play')}</i></button>`;
}
/** Waar het zich afspeelt. Een feat of spell heeft geen class en brengt zijn eigen plek mee; een spell ook kleren, van zijn school. */
export function decorBij(s, wie) {
  const d = decorVan(...wie); if (!s.decor || (s.van[0] === '*' && d.klas)) return d;
  const [plek, ...kleuren] = s.decor.split(' '), spell = s.van[0] === 'Spells'; return { plek, kleuren, pak: spell ? KLEED[wie.find(w => KLEED[w])] || 'ultra' : 'ultra', klas: spell ? 'Wizard' : '', tak: '' };
}
const _loopt = new WeakMap();
/** Teken de schets. `vlug`: de opzet staat er al. */
export function speel(knop, { vlug = false, stil = false } = {}) {
  const k = knop?.dataset.schets, s = SCHETS[k]; if (!s) return () => {};
  _loopt.get(knop)?.();
  const klanken = [...[.02, .4, .8, 1.2].map(t => [t, 'kras']), ...s.klank, [s.eind - 1.2, 'kras']];
  const { plek, kleuren, pak, klas, tak } = decorBij(s, (knop.dataset.van || '').split('|')), doos = { held: pak, licht: kleuren[2], hoed: klas, tak, tegen: tegenVan(k.split('#')[0], plek), tekst: TEKSTEN[k] }, verf = knop.querySelector('.sc-verf'), om = [...k].reduce((n, c) => n + c.charCodeAt(0), 0) % 2 > 0;
  const stop = speelVel(knop.querySelector('svg'), { maak: (t, leef) => { const p = papier(t, { ...doos, leef }); s.teken(p, knop.dataset.wie); p.cam = camera(t, p.klappen); if (verf) kleur(verf, { plek, kleuren }, vlug ? t + 1.6 : t, p.verf, om, p.cam, leef); return p; }, begin: vlug ? HERHAAL : 0, eind: s.eind, klanken, klank: stil ? undefined : kastKlank });
  _loopt.set(knop, stop); return stop;
}
/** Voor een venster: zet hem aan zonder geluid. Wie er een tik op geeft, hoort hem wel. */
export function start(el) { const knop = el?.querySelector?.('.sf-knop'); if (knop) speel(knop, { stil: true }); }

/** Dezelfde knop, op een eigen blaadje. */
export const bladHtml = (...a) => { const k = knopHtml(...a); return k && `<div class="sf-blad">${k}</div>`; };

/** En op een tegel in het Heldenboek. Een tik op de schets speelt hem opnieuw, een tik ernaast bladert verder. */
const opTegel = (k) => k && `<div class="sf-tegel"><span onclick="event.stopPropagation(); window.schetsen.nogEens(this)">${k}</span></div>`;
export const tegelHtml = (...a) => opTegel(knopHtml(...a));
const nogEens = (el) => speel(el.querySelector('.sf-knop'), { vlug: true });

/** De schets van een spell: uit de lijst, en anders een die we uit zijn eigen gegevens opmaken. */
export function spellHtml(spell, vorm = 'blad') {
  const school = spell?.school?.name || spell?.school || ''; if (!spell?.name) return '';
  let k = vind(spell.name, 'Spells'); if (!k) { k = `~${spell.index || spell.name}`; SCHETS[k] = uitSpell(spell); }
  const html = knopVan(k, spell.name, ['Spells', school]); return vorm === 'tegel' ? opTegel(html) : `<div class="sf-blad">${html}</div>`;
}

window.schetsen = { bladHtml, tegelHtml, spellHtml, nogEens, start };
// Eén luisteraar voor alle vensters. De medaillekast heeft zijn eigen knoppen en regelt het zelf.
document.addEventListener('click', (e) => { const knop = e.target.closest?.('.sf-knop:not([data-mk])'); if (knop) speel(knop, { vlug: true }); });
