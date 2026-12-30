// Het archief: tabbladen, indeling, wat er nieuw is, en het venster van een kaartje.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); const j = s.indexOf(tot, i + van.length); assert.ok(j > 0, tot); return s.slice(i, j); };
let K, C, B;
before(async () => {
  globalThis.window ||= {}; window.icon ||= (n) => `<svg data-i="${n}"></svg>`;
  K = await import('data:text/javascript;base64,' + Buffer.from(lees('js', 'kaartenbak.js')).toString('base64'));
  C = lees('js', 'render-campagne.js'); B = lees('js', 'render-bestiarium.js');
});
const namen = (g) => g.map(x => [x.kop, x.items.map(e => e.name).join()]);

describe('De tabbladen', () => {
  const telling = { personages: 12, locaties: 3 };
  it('toont een speler het bestiarium niet, en een DM wel', () => {
    assert.doesNotMatch(K.tabs({ nu: 'personages', telling }), /Bestiarium/);
    assert.match(K.tabs({ nu: 'personages', dm: true, telling }), /Bestiarium/);
    assert.doesNotMatch(K.tabs({ nu: 'personages', dm: true, weg: ['bestiarium'], telling }), /Bestiarium/, 'module uit');
  });
  it('zegt tijdens het zoeken hoeveel er op elk tabblad ligt', () => {
    const rust = K.tabs({ nu: 'personages', telling }), zoekt = K.tabs({ nu: 'personages', telling, treffers: { personages: 2, locaties: 0 } });
    assert.match(rust, />12</); assert.doesNotMatch(rust, /is-leeg|heeft-treffer/);
    assert.doesNotMatch(zoekt, />12</); assert.match(zoekt, /heeft-treffer/); assert.match(zoekt, /is-leeg/);
  });
  it('ontsnapt een zoekwoord in het veld', () => {
    assert.doesNotMatch(K.kop({ nu: 'personages', telling, zoek: '"><img src=x>', invoer: '' }), /"><img src=x>/);
  });
});

describe('De indeling', () => {
  it('legt voorwerpen op rarity van hoog naar laag, en wat er geen heeft achteraan', () => {
    const l = [['a', ''], ['b', 'Common'], ['c', 'Legendary'], ['d', 'Common']].map(([name, r]) => ({ name, data: { rariteit: r } }));
    assert.deepEqual(namen(K.indeel('voorwerpen', 'rarity', l, { rarity: r => r })), [['Legendary', 'c'], ['Common', 'b,d'], ['Zonder rarity', 'a']]);
  });
  it('legt wat geen gebied heeft achteraan', () => {
    const l = [['a', ''], ['b', 'Lindewijk'], ['c', 'Haven']].map(([name, wijk]) => ({ name, data: { wijk } }));
    assert.deepEqual(K.indeel('locaties', 'gebied', l).map(g => g.kop), ['Haven', 'Lindewijk', 'Zonder gebied']);
  });
  it('rekent met challenge als getal', () => {
    const l = ['10', '1/4', '1/8', '2', ''].map(cr => ({ name: 'cr' + cr, statblock: { cr } }));
    assert.deepEqual(K.indeel('bestiarium', 'cr', l).map(g => g.kop), ['CR 1/8', 'CR 1/4', 'CR 2', 'CR 10', 'Zonder challenge']);
  });
  it('ziet Large Beast en Beast (dog) als één creature type', () => {
    const l = ['Large Beast', 'Beast (dog)', 'medium humanoid (elf), neutral'].map(type => ({ name: type, statblock: { type } }));
    assert.deepEqual(K.indeel('bestiarium', 'soort', l).map(g => [g.kop, g.items.length]), [['Beast', 2], ['Humanoid', 1]]);
  });
  it('zet een É bij de E, en laat bij een handvol de strook weg', () => {
    assert.equal(K.beginletter('Élise'), 'E');
    const s = (aantal, zoekt) => K.strook({ type: 'locaties', wijze: 'gebied', groepen: [{ kop: 'A', items: [] }, { kop: 'B', items: [] }], aantal, zoekt });
    assert.equal(s(5), ''); assert.equal(s(40, true), ''); assert.match(s(10), /<select/); assert.doesNotMatch(s(10), /_kb\.spring/); assert.match(s(40), /_kb\.spring\('locaties',1\)/);
  });
  it('geeft Zichtbaarheid alleen aan de DM', () => {
    const z = (dm) => K.keuzes('personages', dm).some(([k]) => k === 'zicht'); assert.equal(z(false), false); assert.equal(z(true), true);
  });
  it('laat bladeren dezelfde volgorde houden als het scherm, behalve bij zoeken', () => {
    assert.match(stuk(C, 'function filterEntities(', '\n}\n'), /return scores \? opNaam : _groepen\(type, opNaam\)\.flatMap\(g => g\.items\)/);
    assert.match(stuk(B, 'function _gefilterd(', '\n}\n'), /_groepen\(uit\)\.flatMap/);
  });
});

describe('Wat er nieuw is', () => {
  const bakje = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  const kaart = (id, zicht = 'visible', geheimen = [], flavours = []) => ({ id, name: id, _visibility: zicht, data: { geheimen: JSON.stringify(geheimen), flavours: JSON.stringify(flavours) } });
  it('is de eerste keer niets, ook niet op een leeg tabblad', () => {
    const o = bakje(), g = K.geheugen('x', o); assert.equal(K.nieuws(kaart('a'), g.gezien('p')), '', 'nog nooit gekeken');
    g.begin('p', []); g.begin('p', [kaart('a')]); assert.equal(K.nieuws(kaart('a'), g.gezien('p')), 'Nieuw', 'de eerste kaart op een leeg tabblad is nieuw');
  });
  it('zegt wat er veranderde, en vergeet het zodra je keek', () => {
    const o = bakje(), g = K.geheugen('x', o); g.begin('p', [kaart('a', 'vague'), kaart('b')]);
    const w = (e) => K.nieuws(e, K.geheugen('x', o).gezien('p'));
    assert.equal(w(kaart('a', 'vague')), ''); assert.equal(w(kaart('a')), 'Nu bekend'); assert.equal(w(kaart('b', 'visible', [{ id: 1 }])), 'Nieuw geheim');
    assert.equal(w(kaart('b', 'visible', [], ['x'])), 'Nieuwe roddel'); assert.equal(w(kaart('c')), 'Nieuw');
    assert.equal(g.zag('p', kaart('a')), true); assert.equal(g.zag('p', kaart('a')), false); assert.equal(w(kaart('a')), '');
  });
  it('is er alleen voor een speler, en nooit over zijn eigen kaartje', () => {
    assert.match(stuk(C, 'function _gezien()', '\n}\n'), /if \(isDM\(\) \|\| !id\) return null/);
    assert.match(stuk(C, 'const _nieuws = ', '\n'), /e\.id !== window\.app\.state\.characterId/);
  });
  it('gaat weg op allebei de manieren om een kaartje te openen', () => {
    assert.match(stuk(C, 'window._tegelKlik = ', '\n};'), /_gezien\(\)\?\.zag\(type, e\)/);
    assert.match(stuk(C, 'window._openDetail = async (', '  try {'), /_gezien\(\)\?\.zag\(tab, _uitLijst\)/);
  });
});

describe('De tegels en het venster', () => {
  it('laat van een brief de eerste regels zien, zonder markeringen', () => {
    assert.equal(K.inkijk('---titel---\n[[np1|Aan J.]]\n![[zegel.png]]De **kisten** komen.\n--Uw V.--'), 'Aan J. De kisten komen. Uw V.');
    const lang = K.inkijk('woord '.repeat(60), 40); assert.ok(lang.length <= 41 && lang.endsWith('woord\u2026'), lang);
  });
  it('zet geen regel onder een naam die toch niet past', () => {
    assert.equal(K.past(' Waard '), 'Waard'); assert.equal(K.past('x'.repeat(27)), '');
  });
  it('biedt vaag aan bij alles wat de server kent, dus niet bij voorwerpen', () => {
    assert.match(C, /const drie = type !== 'voorwerpen';/); assert.match(C, /_ZICHT\.filter\(z => tab !== 'voorwerpen' \|\| z\.stand !== 'vague'\)/);
  });
  it('heeft een plaat, een verhaal en een smalle kolom, en geen balk met één tabblad', () => {
    const s = stuk(C, 'detailTabs.length > 1', '</div></div>'); for (const k of ['ds-plaat', 'ds-tekst', 'ds-zij']) assert.match(s, new RegExp(`class="${k}"`));
    const css = lees('css', 'theme.css'); for (const k of ['.ds-plaat', '.ds-tekst', '.ds-zij', '.ds-wie-rij', '.kb-strook', '.kb-nieuw', '.kb-vers']) assert.ok(css.includes(k), k);
    assert.match(css, /\.cards-grid\.tegel-raster:has\(> \.kb-groep\) \{ grid-auto-flow: row; \}/, 'dense trekt kaartjes boven hun kop');
  });
  it('houdt een staand portret naast de tekst, ook als er geen smalle kolom is', () => {
    assert.match(lees('css', 'theme.css'), /\.ds:not\(:has\(> \.ds-zij\)\):is\(\.ds--liggend, :not\(\.ds--beeld\)\) \{/);
  });
  it('zet geen label bij wat je al ziet', () => { assert.match(stuk(C, "tab === 'documenten' && [", 'continue'), /'docType', 'briefstijl'/); assert.match(stuk(C, 'const _heroBadges = ', '\n'), /b\.label !== 'NPC'/); });
  it('laat het tellertje in de bovenbalk alleen aan de DM zien', () => {
    const s = stuk(lees('js', 'app.js'), 'window._updateDiscoveryChip = ', '\n};');
    assert.match(s, /state\.role !== 'dm'\) return hide\(\);[\s\S]*_ensureDiscoveryData/);
  });
  it('laat een open kaartje liggen als je het een ster geeft, tot het dichtgaat', () => {
    const maak = new Function('favs', 'uitgewaaierd', `
      const _tegelOpen = {}, _tegelPlek = {}, _stapelStandLees = () => uitgewaaierd, _favIds = () => favs;
      ${stuk(C, 'function _liggenBijFavs(', '\n}\n')}\n}\n${stuk(C, 'function _plekVrij(', '\n}\n')}\n}
      return { _tegelOpen, _tegelPlek, bij: () => [..._liggenBijFavs('p', favs)], vrij: () => _plekVrij('p') };`);
    let t = maak(new Set(['a', 'b']), false); t._tegelOpen.p = 'a'; t._tegelPlek.p = { id: 'a', fav: false };
    assert.deepEqual(t.bij(), ['b'], 'niet in de dichte stapel'); assert.equal(t.vrij(), true); assert.equal(t.vrij(), false);
    t._tegelOpen.p = null; assert.deepEqual(t.bij(), ['a', 'b'], 'dicht: nu wel');
    t = maak(new Set(['b']), true); t._tegelOpen.p = 'a'; t._tegelPlek.p = { id: 'a', fav: true };
    assert.deepEqual(t.bij().sort(), ['a', 'b'], 'ster eraf: blijft bij de favorieten zolang hij open is');
    const f = stuk(C, 'window._tegelFavoriet = ', '\n};'); assert.match(f, /open && _tegelOpen\[type\] === id \? \{ alleen: \[id\] \}/);
    for (const k of ['window._tegelDicht = ', 'window._tegelKlik = ']) assert.match(stuk(C, k, '\n};'), /verhuist = _plekVrij\(type\)[\s\S]*verhuist \? \{\} :/);
  });
  it('houdt de totalen helemaal bij de DM: ook in het logboek en op de server', () => {
    assert.match(fs.readFileSync(path.join(__dirname, '..', 'routes', 'api.js'), 'utf8'), /router\.get\('\/ontdekkingen', requireDM,/);
    const r = lees('js', 'render-archief.js'); assert.match(stuk(r, 'function _logboekInhoudHtml(', '\n}\n'), /isDM\(\) \? \[\{ key: 'ontdekt'/); assert.match(stuk(r, 'function _logboekHerteken(', '\n}\n'), /isDM\(\) \? \['ontdekt'\]/);
  });
  it('zet het maatje van het venster weer terug', () => { assert.match(stuk(lees('js', 'app.js'), 'function openModal(', '\n}\n'), /classList\.remove\('modal--wide', 'modal--kaartje'\)/); });
  it('geeft elk tabblad een boekje, ook het venster van een document', () => { for (const k of ['personages', 'locaties', 'organisaties', 'voorwerpen', 'documenten']) assert.match(lees('js', 'app.js'), new RegExp(`hulp_kijk_${k}_info:`)); });
});
