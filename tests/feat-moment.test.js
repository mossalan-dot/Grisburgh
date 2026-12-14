const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Niet elke feat kun je op elk moment kiezen.** Een Origin-feat krijg je bij
// je background, een Fighting Style van een class-feature, een Dragonmark of
// een Dark Gift bij het maken van je personage. Op een ASI-moment stonden ze
// alle vier gewoon tussen de keuzes: de 29 Origin-feats mét een kruis (de eis
// klopte wel), maar de negen Dark Gifts en elf van de dertien Fighting Styles
// zónder enige opmerking. Zo werd het ook gemeld.
describe('Een feat hoort bij een moment', () => {
  it('kent van alle vijf de categorieën waar ze vandaan komen', async () => {
    const { momentVan, MOMENT_LABEL } = await import('../public/js/eisen.js');
    assert.strictEqual(momentVan({ categorie: 'Origin' }), 'origin');
    assert.strictEqual(momentVan({ categorie: 'Epic Boon' }), 'epic');
    assert.strictEqual(momentVan({ categorie: 'Fighting Style' }), 'fighting');
    assert.strictEqual(momentVan({ categorie: 'Dragonmark' }), 'start');
    assert.strictEqual(momentVan({ categorie: 'Dark Gift' }), 'start');
    // General is het enige dat op een ASI hoort, en dat is dus geen moment-eis
    // maar de afwezigheid ervan. Een feat zonder categorie net zo: die van de
    // DM hoort niet stil uit elke lijst te verdwijnen.
    assert.strictEqual(momentVan({ categorie: 'General' }), null);
    assert.strictEqual(momentVan({}), null);
    // Elk moment heeft een zin, anders leest de speler de kale sleutel.
    for (const m of ['origin', 'epic', 'fighting', 'start', 'asi']) {
      assert.ok(MOMENT_LABEL[m], `${m} heeft geen zin`);
    }
  });

  it('dekt elke categorie die in de meegeleverde lijst voorkomt', async () => {
    const { momentVan } = await import('../public/js/eisen.js');
    const feats = require('../bronnen/feats-2024.json');
    const alle = [...(feats.general || []), ...(feats.epic || [])];
    const onbekend = new Set();
    for (const f of alle) {
      if (f.categorie !== 'General' && !momentVan(f)) onbekend.add(f.categorie);
    }
    assert.deepStrictEqual([...onbekend], [],
      'deze categorie heeft geen moment, dus hij staat overal tussen zonder opmerking');
  });

  it('zegt bij een verkeerd moment dat het nooit kan, niet dat het nog niet kan', async () => {
    const E = await import('../public/js/eisen.js');
    const feats = require('../bronnen/feats-2024.json');
    const alert = feats.general.find(f => f.name === 'Alert');
    assert.strictEqual(alert?.categorie, 'Origin', 'Alert is geen Origin-feat meer');
    const prof = { klasse: 'Fighter', level: 8 };
    const opAsi = E.eisenStand(E.eisenUit(alert).eisen, prof,
      { ...E.kennisVan({}, {}), moment: 'asi' });
    assert.strictEqual(opAsi.haalt, false);
    const bijHetMaken = E.eisenStand(E.eisenUit(alert).eisen, prof,
      { ...E.kennisVan({}, {}), moment: 'origin' });
    assert.strictEqual(bijHetMaken.haalt, true);
  });
});

// En de twee lijsten die hem aanbieden. Allebei boden ze te veel aan, en
// allebei op hun eigen manier — vandaar twee toetsen en niet één.
describe('De keuzelijsten bieden alleen aan wat er mag', () => {
  it('op de tijdlijn: de ASI-lijst laat weg wat ergens anders hoort', async () => {
    const E = await import('../public/js/eisen.js');
    const rp = lees('public/js/render-progressie.js');
    const a = rp.indexOf('function _featNames(');
    assert.ok(a > 0, '_featNames staat niet meer waar het stond');
    const blok = rp.slice(a, rp.indexOf('\n}', a) + 2);
    const lib = {
      general: [
        { name: 'Grappler', categorie: 'General' },
        { name: 'Alert', categorie: 'Origin' },
        { name: 'Archery', categorie: 'Fighting Style' },
        { name: 'Mark of Storm', categorie: 'Dragonmark' },
        { name: 'Living Shadow', categorie: 'Dark Gift' },
        { name: 'Eigen Vondst' },
      ],
      epic: [{ name: 'Boon of Speed', categorie: 'Epic Boon' }],
    };
    const zand = { _curFeats: lib, momentVan: E.momentVan, _EPIC_FEATS: [], _GENERAL_FEATS: [] };
    vm.runInNewContext(`${blok}\nthis.f = _featNames;`, zand);
    assert.deepStrictEqual(zand.f(false), ['Grappler', 'Eigen Vondst'],
      'een feat zonder categorie hoort te blijven staan, de rest hoort ergens anders');
    assert.deepStrictEqual(zand.f(true), ['Boon of Speed']);
  });

  it('in de personagemaker: de ASI-lijst is de General feats', () => {
    const pm = lees('public/js/personage-maken.js');
    assert.match(pm, /const lijstAsi = feats\.filter\(f => f\.soort === 'general'\)/,
      "de ASI-lijst is weer 'alles behalve een boon'");
    // En `featLijst` moet die soort dan ook geven.
    const pc = require('../lib/personage-concept');
    const prog = { feats: { general: [
      { name: 'Grappler', categorie: 'General' },
      { name: 'Alert', categorie: 'Origin' },
      { name: 'Archery', categorie: 'Fighting Style' },
      { name: 'Mark of Storm', categorie: 'Dragonmark' },
      { name: 'Living Shadow', categorie: 'Dark Gift' },
      { name: 'Eigen Vondst' },
    ], epic: [{ name: 'Boon of Speed', categorie: 'Epic Boon' }] } };
    const soort = Object.fromEntries(pc.featLijst(prog).map(f => [f.naam, f.soort]));
    assert.deepStrictEqual(soort, {
      Grappler: 'general', Alert: 'origin', Archery: 'fighting',
      'Mark of Storm': 'start', 'Living Shadow': 'start',
      'Eigen Vondst': 'general', 'Boon of Speed': 'boon',
    });
  });
});
