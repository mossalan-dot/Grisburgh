// **Het venster achter een feat heeft tabbladen.** Wat hij vraagt en wat hij
// oplevert zijn twee lijsten die onder de beschrijving stonden — en dat venster
// werd te lang: gemeten op productie staat het eisblok op 744 px, dus onder de
// vouw van elke telefoon, en met negen benefits erbij komt het boven de 1200.
//
// Twee dingen worden hier getoetst, en allebei door de échte code te draaien:
// welk paneel een tabblad krijgt (een leeg paneel niet), en dat het benefitblok
// niet meer afhangt van de vraag wélke class aan de eis voldoet. Dat laatste
// was een echte fout: hij hing achter een vroege uitstap op
// `_klassenVoorFeat`, dus een feat zonder eis — 101 van de 247 in Grisburgh,
// elke Origin feat — liet zijn benefits niet zien. Onzichtbaar, want er draagt
// op dit moment precies één feat benefits.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const SRC = path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js');
const src = () => fs.readFileSync(SRC, 'utf8');

// Eén functie eruit knippen op accoladebalans, zodat de toets op de echte
// code staat en niet op een kopie die meteen gaat afwijken.
function functieUit(bron, naam) {
  const van = bron.indexOf(`function ${naam}(`);
  assert.ok(van > 0, `${naam} staat er niet meer`);
  let diep = 0, i = bron.indexOf('{', van);
  for (let j = i; j < bron.length; j++) {
    if (bron[j] === '{') diep++;
    else if (bron[j] === '}' && --diep === 0) return bron.slice(van, j + 1);
  }
  assert.fail(`${naam} loopt niet dicht`);
}

describe('Het venster achter een feat', () => {
  // ── De twee panelen ──────────────────────────────────────────────────────
  // Ze krijgen hun eigen blokken aangeleverd, zodat de toets gaat over de
  // vraag die hier gesteld wordt: hangt het paneel af van zijn eigen data?
  function panelen({ eis = '', geeft = '', klassen = null }) {
    const bron = src();
    const zand = {
      _eisBlokHtml: () => eis,
      _geeftBlokHtml: () => geeft,
      _klassenVoorFeat: () => klassen,
      _featRij: (label, lijst) => (lijst.length ? `<rij>${label}</rij>` : ''),
      _featSpreukRij: () => '',
    };
    vm.runInNewContext(
      functieUit(bron, '_vereistenHtml') + '\n' + functieUit(bron, '_abilitiesHtml')
      + '\nthis.v = _vereistenHtml; this.a = _abilitiesHtml;', zand);
    return { vereisten: zand.v({}), abilities: zand.a({}) };
  }

  it('toont de benefits van een feat die niets vraagt', () => {
    // Geen eis, dus geen enkele class "voldoet eraan" en `_klassenVoorFeat`
    // geeft null. Precies het geval dat eerder niets liet zien.
    const p = panelen({ geeft: '<div class="vk-geeft">Constitution +1</div>', klassen: null });
    assert.match(p.abilities, /vk-geeft/,
      'een feat zonder eis laat zijn benefits niet zien — de oude uitstap op _klassenVoorFeat is terug');
    assert.equal(p.vereisten, '', 'zonder eis hoort er geen vereisten-paneel te zijn');
  });

  it('toont de eis van een feat waar geen enkele class aan voldoet', () => {
    // "species Elf" is een eis die geen class haalt.
    const p = panelen({ eis: '<div class="vk-eis">Elf</div>', klassen: null });
    assert.match(p.vereisten, /vk-eis/, 'de eis valt weg zodra geen class eraan voldoet');
  });

  it('zet Via de eis bij de vereisten en niet bij de abilities', () => {
    const p = panelen({ eis: '<div class="vk-eis">Level 4</div>',
                        klassen: { viaEis: ['Fighter'], viaSpreuk: [], geeftSpreuk: [] } });
    assert.match(p.vereisten, /<rij>Via de eis<\/rij>/, 'Via de eis staat niet bij de vereisten');
    assert.equal(p.abilities, '', 'Via de eis is bij de abilities beland');
  });

  it('laat een paneel weg zolang er niets in staat', () => {
    const p = panelen({});
    assert.equal(p.vereisten, '', 'leeg vereisten-paneel levert toch opmaak');
    assert.equal(p.abilities, '', 'leeg abilities-paneel levert toch opmaak');
  });

  // ── De tabbalk ───────────────────────────────────────────────────────────
  // De keuze zelf: welke panelen een tabblad krijgen, welke er open staat, en
  // dat er bij één paneel helemaal geen balk komt.
  function tabs({ body = '', vereisten = '', abilities = '', haalt = undefined, dm = false, naam = 'Proef' }) {
    const bron = src();
    const van = bron.indexOf('  const eisStand = _eisStand(it);');
    const tot = bron.indexOf('  window.app.openModal(it.naam', van);
    assert.ok(van > 0 && tot > van, 'het panelenblok staat niet meer waar het stond');
    const zand = {
      body, esc: (s) => String(s), icon: (n) => `<svg data-ic="${n}"></svg>`,
      _vereistenHtml: () => vereisten, _abilitiesHtml: () => abilities,
      // Geen stand betekent: de DM kijkt, of de feat vraagt niets.
      _eisStand: () => (haalt === undefined ? null : { haalt }),
      // **Het tabblad *Spelers* is van de DM.** Wie houdt deze feature zelf
      // bij — met zijn bolletjes, zijn keuze en zijn aantekening. Een speler
      // hoort dat niet te zien: het gaat over de anderen aan tafel.
      isDM: () => dm,
      it: { naam },
    };
    vm.runInNewContext(bron.slice(van, tot)
      + '\nthis.html = tabsHtml; this.tabs = metTabs; this.n = panelen.length;', zand);
    return zand;
  }

  it('geeft de DM een tabblad Spelers, en de speler niet', () => {
    const vanDM = tabs({ body: '<p>tekst</p>', dm: true });
    assert.match(vanDM.html, /data-dtab="spelers"/, 'de DM ziet niet wie dit bijhoudt');
    assert.match(vanDM.html, /class="vd-wie"/, 'er is geen vak om het in te laden');
    const speler = tabs({ body: '<p>tekst</p>', dm: false });
    assert.ok(!/data-dtab="spelers"/.test(speler.html),
      'een speler ziet wat de anderen aan tafel bijhouden');
  });

  it('zet geen tabbalk neer als alleen de beschrijving iets zegt', () => {
    const t = tabs({ body: '<p>De tekst</p>' });
    assert.equal(t.tabs, false, 'één paneel krijgt toch een tabbalk');
    assert.ok(!/detail-tab/.test(t.html), 'er staat een tabblad bij één paneel');
    assert.match(t.html, /De tekst/, 'de beschrijving is verdwenen');
  });

  it('zet drie tabbladen neer als alle drie iets zeggen, met de eerste open', () => {
    const t = tabs({ body: '<p>tekst</p>', vereisten: '<i>eis</i>', abilities: '<b>gave</b>' });
    assert.equal(t.n, 3);
    const labels = [...t.html.matchAll(/data-dtab="(\w+)">([^<]+)</g)].map(m => [m[1], m[2]]);
    assert.deepEqual(labels, [['verhaal', 'Beschrijving'], ['vereisten', 'Vereisten'], ['abilities', 'Abilities']],
      'de tabbladen heten niet zoals in de editor');
    // Precies één staat open, en de rest is verborgen — anders staan er twee
    // panelen tegelijk of geen enkele.
    assert.equal((t.html.match(/detail-tab--active/g) || []).length, 1);
    assert.equal((t.html.match(/class="hidden"/g) || []).length, 2);
  });

  it('slaat het tabblad over dat niets zegt', () => {
    const t = tabs({ body: '<p>tekst</p>', abilities: '<b>gave</b>' });
    assert.equal(t.n, 2);
    assert.ok(!/data-dtab="vereisten"/.test(t.html), 'er staat een leeg vereisten-tabblad');
    assert.match(t.html, /data-dtab="abilities"/);
  });

  // ── Het merkteken op het tabblad ─────────────────────────────────────────
  // Het eisblok zat eerst altijd in beeld; achter een klik kan een speler het
  // venster sluiten zonder te weten dát hij de feat niet haalt.
  it('zet een kruisje op Vereisten als de speler de feat niet haalt', () => {
    const t = tabs({ body: '<p>tekst</p>', vereisten: '<i>eis</i>', haalt: false });
    const knop = t.html.match(/<button[^>]*data-dtab="vereisten">[\s\S]*?<\/button>/)[0];
    assert.match(knop, /detail-tab--let/, 'het tabblad meldt niet dat de eis knelt');
    assert.match(knop, /detail-tab-merk/, 'er staat geen merkteken op het tabblad');
  });

  it('zwijgt als de speler de feat wél haalt', () => {
    const t = tabs({ body: '<p>tekst</p>', vereisten: '<i>eis</i>', haalt: true });
    assert.ok(!/detail-tab--let/.test(t.html), '"je voldoet hieraan" is geen nieuws');
  });

  it('zwijgt bij de DM, die naar de bibliotheek kijkt en niet naar één blad', () => {
    const t = tabs({ body: '<p>tekst</p>', vereisten: '<i>eis</i>' });
    assert.ok(!/detail-tab--let/.test(t.html), 'de DM krijgt een kruisje te zien');
  });

  // ── De bedrading ─────────────────────────────────────────────────────────
  it('bindt de tabbladen met dezelfde helper als het houder-venster', () => {
    const bron = src();
    assert.match(bron, /if \(metTabs\) _tabsBinden\(/, 'het feat-venster bindt zijn tabbladen niet');
    assert.match(bron, /_tabsBinden\(vak, \['verhaal', 'eigenschappen', 'spellcasting'\]\)/,
      'het houder-venster houdt zijn eigen kopie van de lus');
    assert.equal((bron.match(/function _tabsBinden/g) || []).length, 1, 'er zijn twee bindingen');
  });

  // Met tabbladen staat de beschrijving in het ene paneel en een trede van een
  // Epic Boon in het andere: één querySelector pakt dan maar de eerste.
  it('laat de spreuknamen in élk prozablok oplichten', () => {
    // (Het gaat om `querySelectorAll` + forEach, niet om wat er in de body
    // staat: daar is sinds 31 dec ook het koppelen van gereedschap bij gekomen.)
    assert.match(src(), /querySelectorAll\('\.prog-detail-desc'\)\.forEach\(d => \{? ?window\.spreuken/,
      'alleen het eerste prozablok krijgt zijn spreukknoppen');
  });
});
